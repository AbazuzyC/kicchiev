import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import type { Book } from "@/types/library";

function hexToRgb(hex: string) {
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

function toWinAnsiSafe(text: string): string {
  return String(text ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toWinAnsiSafe(text);
  const words = safe.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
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

export async function generateClientBookPdf(book: Book): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(book.title));
  pdfDoc.setAuthor(toWinAnsiSafe(book.author));
  pdfDoc.setCreator("Kicchiev Digital Library");

  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serifRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const sansRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const mono = await pdfDoc.embedFont(StandardFonts.Courier);

  const W = 595.28;
  const H = 841.89;
  const TOTAL_PAGES = 4;
  const coverBg = hexToRgb(book.coverTheme?.bg || "#6B5850");
  const coverAccent = hexToRgb(book.coverTheme?.accent || "#AEDDBB");

  // Page 1: Cover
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

    page.drawRectangle({
      x: 54,
      y: H - 140,
      width: W - 108,
      height: 76,
      color: coverBg,
    });
    page.drawText("KICCHIEV  -  KOLEKSI PERPUSTAKAAN DIGITAL", {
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

    const titleLines = wrapText(book.title, serifBold, 32, W - 116);
    let y = H - 268;
    for (const line of titleLines) {
      page.drawText(line, { x: 54, y, size: 32, font: serifBold, color: CHOCO_DEEP });
      y -= 40;
    }

    y -= 6;
    const subLines = wrapText(book.subtitle, serifRegular, 15, W - 116);
    for (const line of subLines) {
      page.drawText(line, { x: 54, y, size: 15, font: serifRegular, color: CHOCO_MUTED });
      y -= 22;
    }

    page.drawRectangle({ x: 54, y: y - 34, width: W - 108, height: 12, color: MINT });
    page.drawRectangle({ x: 54, y: y - 48, width: 140, height: 6, color: CHOCO });

    page.drawRectangle({
      x: 54,
      y: 78,
      width: W - 108,
      height: 118,
      color: CANVAS,
      borderColor: BORDER,
      borderWidth: 1,
    });
    page.drawText("PENGARANG", { x: 74, y: 168, size: 8.5, font: sansBold, color: CHOCO_MUTED });
    page.drawText(toWinAnsiSafe(book.author), {
      x: 74,
      y: 146,
      size: 16,
      font: serifBold,
      color: CHOCO_DEEP,
    });
    page.drawText(`Penerbit: ${toWinAnsiSafe(book.publisher)}`, {
      x: 74,
      y: 118,
      size: 10.5,
      font: sansRegular,
      color: CHOCO,
    });
    page.drawText(
      `Tahun Terbit: ${book.year}  |  ${book.pages} Halaman  |  ${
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

  // Page 2: Metadata & Synopsis
  {
    const page = pdfDoc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
    page.drawText("Identitas Buku & Sinopsis", {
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

    const rows = [
      ["Judul", book.title],
      ["Pengarang", book.author],
      ["Penerbit", book.publisher],
      ["Tahun Terbit", String(book.year)],
      ["EISBN", book.eisbn],
      ["Kategori", book.category],
      ["Format", book.hasAudiobook ? "PDF + Audiobook" : "E-Book PDF"],
      ["Eksemplar", `${book.totalCopies} Copy Digital`],
    ];

    let y = H - 134;
    for (const [label, val] of rows) {
      page.drawRectangle({ x: 54, y: y - 8, width: W - 108, height: 26, color: CANVAS });
      page.drawText(label, { x: 64, y, size: 9.5, font: sansBold, color: CHOCO_MUTED });
      page.drawText(toWinAnsiSafe(val), {
        x: 184,
        y,
        size: 10,
        font: sansRegular,
        color: CHOCO_DEEP,
      });
      y -= 30;
    }

    y -= 20;
    page.drawText("Sinopsis", { x: 54, y, size: 14, font: serifBold, color: CHOCO_DEEP });
    y -= 24;
    for (const line of wrapText(book.synopsis, serifRegular, 12, W - 108)) {
      page.drawText(line, { x: 54, y, size: 12, font: serifRegular, color: CHOCO_DEEP });
      y -= 19;
    }

    page.drawText("Halaman 2 dari 4", {
      x: W - 140,
      y: 30,
      size: 8.5,
      font: sansRegular,
      color: CHOCO_MUTED,
    });
  }

  // Pages 3 & 4: Chapters
  for (let i = 0; i < 2; i++) {
    const ch = book.chapters[i] || book.chapters[0];
    const page = pdfDoc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });

    page.drawRectangle({ x: 54, y: H - 68, width: 112, height: 20, color: MINT });
    page.drawText(`BAGIAN ${i + 1}`, {
      x: 64,
      y: H - 61,
      size: 8.5,
      font: sansBold,
      color: MINT_INK,
    });

    let y = H - 110;
    for (const line of wrapText(ch?.title || `Bagian ${i + 1}`, serifBold, 20, W - 108)) {
      page.drawText(line, { x: 54, y, size: 20, font: serifBold, color: CHOCO_DEEP });
      y -= 28;
    }
    page.drawLine({
      start: { x: 54, y: y + 6 },
      end: { x: W - 54, y: y + 6 },
      thickness: 1,
      color: BORDER,
    });
    y -= 24;

    const paras = ch?.paragraphs?.length
      ? ch.paragraphs
      : [book.synopsis, `Edisi digital resmi di perpustakaan Kicchiev.`];
    for (const p of paras) {
      for (const line of wrapText(p, serifRegular, 12, W - 108)) {
        if (y < 80) break;
        page.drawText(line, { x: 54, y, size: 12, font: serifRegular, color: CHOCO_DEEP });
        y -= 20;
      }
      y -= 12;
    }

    page.drawText(`Halaman ${3 + i} dari ${TOTAL_PAGES}`, {
      x: W - 140,
      y: 30,
      size: 8.5,
      font: sansRegular,
      color: CHOCO_MUTED,
    });
  }

  return await pdfDoc.save();
}
