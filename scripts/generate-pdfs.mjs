import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

const CANVAS = hexToRgb("#F7FBF8");
const PAPER = hexToRgb("#FFFFFF");
const CHOCO = hexToRgb("#6B5850");
const CHOCO_DEEP = hexToRgb("#4A3C36");
const CHOCO_MUTED = hexToRgb("#88766E");
const MINT = hexToRgb("#AEDDBB");
const MINT_BORDER = hexToRgb("#84BE96");
const MINT_INK = hexToRgb("#234730");
const BORDER = hexToRgb("#D7E6DC");

function toWinAnsiSafe(text) {
  return String(text ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function wrapText(text, font, fontSize, maxWidth) {
  const safe = toWinAnsiSafe(text);
  const words = safe.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawFooter(page, font, pageNum, totalPages, bookTitle) {
  const { width } = page.getSize();
  page.drawLine({
    start: { x: 52, y: 48 },
    end: { x: width - 52, y: 48 },
    thickness: 0.75,
    color: BORDER,
  });
  page.drawText(toWinAnsiSafe(`Kicchiev  |  ${bookTitle}`), {
    x: 52,
    y: 30,
    size: 8.5,
    font,
    color: CHOCO_MUTED,
  });
  const rightText = `Halaman ${pageNum} dari ${totalPages}`;
  const rw = font.widthOfTextAtSize(rightText, 8.5);
  page.drawText(rightText, {
    x: width - 52 - rw,
    y: 30,
    size: 8.5,
    font,
    color: CHOCO_MUTED,
  });
}

async function generateBookPdf(book) {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(book.title));
  pdfDoc.setAuthor(toWinAnsiSafe(book.author));
  pdfDoc.setSubject(toWinAnsiSafe(book.category));
  pdfDoc.setCreator("Kicchiev Digital Library");

  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serifRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const sansRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const mono = await pdfDoc.embedFont(StandardFonts.Courier);

  const W = 595.28;
  const H = 841.89;
  const TOTAL_PAGES = 6;
  const coverBg = hexToRgb(book.coverTheme?.bg || "#6B5850");
  const coverAccent = hexToRgb(book.coverTheme?.accent || "#AEDDBB");

  // --- PAGE 1: COVER ---
  {
    const page = pdfDoc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: CANVAS });
    page.drawRectangle({
      x: 34,
      y: 34,
      width: W - 68,
      height: H - 68,
      borderColor: CHOCO,
      borderWidth: 2,
      color: PAPER,
    });

    // Top Header Band
    page.drawRectangle({
      x: 54,
      y: H - 140,
      width: W - 108,
      height: 76,
      color: coverBg,
    });
    page.drawText("KICCHIEV  -  PERPUSTAKAAN DIGITAL", {
      x: 74,
      y: H - 96,
      size: 9.5,
      font: sansBold,
      color: CANVAS,
    });
    page.drawText(`EISBN ${toWinAnsiSafe(book.eisbn)}`, {
      x: 74,
      y: H - 118,
      size: 9,
      font: mono,
      color: coverAccent,
    });

    // Category pill in #AEDDBB
    const catLabel = toWinAnsiSafe(book.category.toUpperCase());
    const catWidth = sansBold.widthOfTextAtSize(catLabel, 10) + 28;
    page.drawRectangle({
      x: 54,
      y: H - 204,
      width: catWidth,
      height: 28,
      color: MINT,
      borderColor: MINT_BORDER,
      borderWidth: 1,
    });
    page.drawText(catLabel, {
      x: 68,
      y: H - 194,
      size: 10,
      font: sansBold,
      color: MINT_INK,
    });

    // Title
    const titleLines = wrapText(book.title, serifBold, 34, W - 116);
    let y = H - 270;
    for (const line of titleLines) {
      page.drawText(line, { x: 54, y, size: 34, font: serifBold, color: CHOCO_DEEP });
      y -= 42;
    }

    // Subtitle
    y -= 6;
    const subLines = wrapText(book.subtitle, serifRegular, 15.5, W - 116);
    for (const line of subLines) {
      page.drawText(line, { x: 54, y, size: 15.5, font: serifRegular, color: CHOCO_MUTED });
      y -= 23;
    }

    // Decorative editorial rule + motif block
    page.drawRectangle({
      x: 54,
      y: y - 40,
      width: W - 108,
      height: 12,
      color: MINT,
    });
    page.drawRectangle({
      x: 54,
      y: y - 54,
      width: 140,
      height: 6,
      color: CHOCO,
    });

    // Bottom author & publisher block
    page.drawRectangle({
      x: 54,
      y: 78,
      width: W - 108,
      height: 120,
      color: CANVAS,
      borderColor: BORDER,
      borderWidth: 1,
    });
    page.drawText("PENGARANG", { x: 74, y: 170, size: 8.5, font: sansBold, color: CHOCO_MUTED });
    page.drawText(toWinAnsiSafe(book.author), { x: 74, y: 148, size: 16, font: serifBold, color: CHOCO_DEEP });
    page.drawText(`Penerbit: ${toWinAnsiSafe(book.publisher)}`, {
      x: 74,
      y: 118,
      size: 10.5,
      font: sansRegular,
      color: CHOCO,
    });
    page.drawText(
      `Tahun Terbit: ${book.year}   |   ${book.pages} Halaman   |   ${
        book.hasAudiobook ? "PDF + Audiobook" : "E-Book PDF"
      }`,
      {
        x: 74,
        y: 98,
        size: 9.5,
        font: sansRegular,
        color: CHOCO_MUTED,
      }
    );
  }

  // --- PAGE 2: IDENTITAS & SINOPSIS ---
  {
    const page = pdfDoc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });

    page.drawText("Halaman Identitas & Sinopsis Buku", {
      x: 54,
      y: H - 82,
      size: 20,
      font: serifBold,
      color: CHOCO_DEEP,
    });
    page.drawLine({
      start: { x: 54, y: H - 96 },
      end: { x: W - 54, y: H - 96 },
      thickness: 1.5,
      color: CHOCO,
    });

    const metaRows = [
      ["Judul Buku", book.title],
      ["Subjudul", book.subtitle],
      ["Pengarang", book.author],
      ["Penerbit", book.publisher],
      ["Tahun Terbit", String(book.year)],
      ["EISBN", book.eisbn],
      ["Kategori", book.category],
      ["Format", book.hasAudiobook ? "PDF + Audiobook" : "E-Book PDF"],
      ["Ketersediaan", `${book.totalCopies} Eksemplar Lisensi Digital`],
    ];

    let y = H - 134;
    for (const [label, val] of metaRows) {
      page.drawRectangle({
        x: 54,
        y: y - 8,
        width: W - 108,
        height: 26,
        color: CANVAS,
      });
      page.drawText(label, { x: 64, y, size: 9.5, font: sansBold, color: CHOCO_MUTED });
      page.drawText(toWinAnsiSafe(val), { x: 184, y, size: 10, font: sansRegular, color: CHOCO_DEEP });
      y -= 30;
    }

    y -= 18;
    page.drawText("Sinopsis Koleksi", { x: 54, y, size: 14, font: serifBold, color: CHOCO_DEEP });
    y -= 24;
    const synLines = wrapText(book.synopsis, serifRegular, 12, W - 108);
    for (const line of synLines) {
      page.drawText(line, { x: 54, y, size: 12, font: serifRegular, color: CHOCO_DEEP });
      y -= 19;
    }

    y -= 22;
    page.drawRectangle({
      x: 54,
      y: y - 72,
      width: W - 108,
      height: 86,
      color: MINT,
      borderColor: MINT_BORDER,
      borderWidth: 1,
    });
    page.drawText("KETENTUAN PEMINJAMAN DIGITAL (KICCHIEV)", {
      x: 68,
      y: y - 6,
      size: 9.5,
      font: sansBold,
      color: MINT_INK,
    });
    const notice = wrapText(
      "Setiap eksemplar digital dipinjamkan selama maksimal 7 hari (1 minggu). Setelah masa pinjam berakhir, akses PDF & Audiobook otomatis ditutup dan eksemplar dikembalikan ke antrean pembaca berikutnya.",
      sansRegular,
      9.5,
      W - 136
    );
    let ny = y - 26;
    for (const line of notice) {
      page.drawText(line, { x: 68, y: ny, size: 9.5, font: sansRegular, color: CHOCO_DEEP });
      ny -= 15;
    }

    drawFooter(page, sansRegular, 2, TOTAL_PAGES, book.title);
  }

  // --- PAGE 3: DAFTAR ISI & PENGANTAR ---
  {
    const page = pdfDoc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });

    page.drawText("Daftar Isi & Pengantar Pembaca", {
      x: 54,
      y: H - 82,
      size: 20,
      font: serifBold,
      color: CHOCO_DEEP,
    });
    page.drawLine({
      start: { x: 54, y: H - 96 },
      end: { x: W - 54, y: H - 96 },
      thickness: 1.5,
      color: CHOCO,
    });

    let y = H - 136;
    const tocItems = [
      ["Halaman 1", "Sampul Depan Koleksi"],
      ["Halaman 2", "Identitas Buku, EISBN & Sinopsis"],
      ["Halaman 3", "Daftar Isi & Pengantar Pembaca"],
      ...book.chapters.map((ch, idx) => [`Halaman ${4 + idx}`, ch.title]),
    ];

    for (const [pg, label] of tocItems) {
      page.drawText(toWinAnsiSafe(label), { x: 54, y, size: 11.5, font: sansBold, color: CHOCO_DEEP });
      const pw = mono.widthOfTextAtSize(pg, 10);
      page.drawText(pg, { x: W - 54 - pw, y, size: 10, font: mono, color: CHOCO_MUTED });
      page.drawLine({
        start: { x: 54, y: y - 10 },
        end: { x: W - 54, y: y - 10 },
        thickness: 0.6,
        color: BORDER,
      });
      y -= 34;
    }

    y -= 20;
    page.drawText("Catatan Pengantar", { x: 54, y, size: 14, font: serifBold, color: CHOCO_DEEP });
    y -= 24;
    const introParagraphs = [
      `Selamat datang di edisi pembaca digital "${book.title}" karya ${book.author}. Edisi ini disiapkan khusus untuk anggota Kicchiev agar dapat dinikmati dengan nyaman baik melalui desktop maupun perangkat seluler.`,
      "Selama masa peminjaman 7 hari, Anda dapat membaca halaman PDF, menyesuaikan pembesaran teks, serta mendengarkan versi Audiobook bila tersedia pada koleksi ini.",
    ];

    for (const para of introParagraphs) {
      const lines = wrapText(para, serifRegular, 12, W - 108);
      for (const line of lines) {
        page.drawText(line, { x: 54, y, size: 12, font: serifRegular, color: CHOCO_DEEP });
        y -= 20;
      }
      y -= 12;
    }

    drawFooter(page, sansRegular, 3, TOTAL_PAGES, book.title);
  }

  // --- PAGES 4-6: CHAPTERS ---
  for (let i = 0; i < 3; i++) {
    const ch = book.chapters[i] || {
      title: `Bab ${i + 1}: Penutup`,
      paragraphs: ["Terima kasih telah membaca koleksi Kicchiev."],
    };
    const page = pdfDoc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });

    // Top running label
    page.drawRectangle({
      x: 54,
      y: H - 68,
      width: 112,
      height: 20,
      color: MINT,
    });
    page.drawText(`BAGIAN ${i + 1} DARI 3`, {
      x: 64,
      y: H - 61,
      size: 8.5,
      font: sansBold,
      color: MINT_INK,
    });

    let y = H - 110;
    const chLines = wrapText(ch.title, serifBold, 21, W - 108);
    for (const line of chLines) {
      page.drawText(line, { x: 54, y, size: 21, font: serifBold, color: CHOCO_DEEP });
      y -= 28;
    }
    page.drawLine({
      start: { x: 54, y: y + 6 },
      end: { x: W - 54, y: y + 6 },
      thickness: 1,
      color: BORDER,
    });
    y -= 22;

    const extendedParagraphs = [
      ...ch.paragraphs,
      `Dalam konteks pembahasan "${book.title}", gagasan pada bab ini menegaskan pentingnya ketekunan membaca dan berdialog dengan sumber rujukan yang terpercaya. Pembaca diajak merefleksikan bagaimana konsep yang dipaparkan ${book.author} dapat diterapkan pada kegiatan sehari-hari.`,
      `Setelah menuntaskan bagian ini, Anda dapat menuliskan ulasan pribadi pada halaman detail buku di katalog Kicchiev atau mengembalikan buku lebih awal agar pembaca dalam antrean segera memperoleh akses.`,
    ];

    for (const para of extendedParagraphs) {
      const lines = wrapText(para, serifRegular, 12.2, W - 108);
      for (const line of lines) {
        if (y < 84) break;
        page.drawText(line, { x: 54, y, size: 12.2, font: serifRegular, color: CHOCO_DEEP });
        y -= 21;
      }
      y -= 14;
    }

    drawFooter(page, sansRegular, 4 + i, TOTAL_PAGES, book.title);
  }

  return await pdfDoc.save();
}

async function main() {
  const catalogPath = resolve(process.cwd(), "src/data/books-catalog.json");
  const outDir = resolve(process.cwd(), "public/pdfs");
  if (!existsSync(outDir)) {
    mkdirSync(outDir, { recursive: true });
  }

  const books = JSON.parse(readFileSync(catalogPath, "utf-8"));
  for (const book of books) {
    const bytes = await generateBookPdf(book);
    const outPath = resolve(outDir, `${book.id}.pdf`);
    writeFileSync(outPath, bytes);
    console.log(`[generate-pdfs] Wrote ${book.id}.pdf (${bytes.length} bytes)`);
  }
  console.log(`[generate-pdfs] Done! Generated ${books.length} PDF files.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
