import { searchBooksGeneral, searchGalleryItems } from "@/lib/library-engine";
import type { Book, BookAvailability, GalleryItem } from "@/types/library";

export interface BotSuggestionLink {
  label: string;
  href: string;
  badge?: string;
}

export interface LibrarianBotResponse {
  text: string;
  links: BotSuggestionLink[];
  canEscalate: boolean;
}

export function getBookShelfZone(category: string): {
  zoneName: string;
  zoneId: string;
} {
  const lower = category.toLowerCase();
  if (lower.includes("fiksi") || lower.includes("sejarah") || lower.includes("budaya")) {
    return { zoneName: "Zona A (Rak Sastra, Sejarah & Budaya)", zoneId: "zona-a" };
  }
  if (
    lower.includes("teknologi") ||
    lower.includes("komputer") ||
    lower.includes("sains") ||
    lower.includes("filsafat") ||
    lower.includes("psikologi")
  ) {
    return {
      zoneName: "Zona B (Rak Teknologi, Sains & Filsafat)",
      zoneId: "zona-b",
    };
  }
  return {
    zoneName: "Zona C (Rak Bisnis, Desain & Pengembangan Diri)",
    zoneId: "zona-c",
  };
}

const BOT_STOP_WORDS = new Set([
  "apakah",
  "apa",
  "ada",
  "buku",
  "koleksi",
  "tersedia",
  "bisa",
  "dipinjam",
  "pinjam",
  "saya",
  "aku",
  "mau",
  "ingin",
  "cari",
  "carikan",
  "tolong",
  "yang",
  "di",
  "ke",
  "dari",
  "untuk",
  "tentang",
  "dengan",
  "dan",
  "atau",
  "ini",
  "itu",
  "dong",
  "ya",
  "nih",
  "gak",
  "tidak",
  "kicchiev",
  "rekomendasi",
  "status",
  "foto",
  "gambar",
  "galeri",
  "citra",
  "diam",
  "arsip",
  "masih",
  "sudah",
  "bagaimana",
  "gimana",
  "cara",
  "dimana",
  "mana",
  "berapa",
  "lihat",
]);

function extractKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !BOT_STOP_WORDS.has(w));
}

function findMatchingBooks(books: Book[], query: string): Book[] {
  const keywords = extractKeywords(query);
  if (keywords.length === 0) return [];

  const exact = searchBooksGeneral(books, keywords.join(" "));
  if (exact.length > 0) return exact;

  const scored = books
    .map((book) => {
      const haystack = [
        book.title,
        book.subtitle,
        book.author,
        book.publisher,
        book.eisbn,
        book.category,
        String(book.year),
        book.synopsis,
        book.audiobook?.narrator || "",
      ]
        .join(" ")
        .toLowerCase();
      const score = keywords.reduce(
        (acc, kw) => (haystack.includes(kw) ? acc + 1 : acc),
        0
      );
      return { book, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.book);
}

function findMatchingGallery(items: GalleryItem[], query: string): GalleryItem[] {
  const keywords = extractKeywords(query);
  if (keywords.length === 0) return [];

  const exact = searchGalleryItems(items, keywords.join(" "));
  if (exact.length > 0) return exact;

  const scored = items
    .map((item) => {
      const haystack = [
        item.title,
        item.creator,
        item.mediaType,
        item.era,
        item.yearLabel,
        item.category,
        item.location,
        item.sourceArchive,
        item.callNumber,
        item.description,
        item.bibliographicNotes,
      ]
        .join(" ")
        .toLowerCase();
      const score = keywords.reduce(
        (acc, kw) => (haystack.includes(kw) ? acc + 1 : acc),
        0
      );
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.item);
}

export function generateLibrarianBotReply(
  query: string,
  books: Book[],
  galleryItems: GalleryItem[],
  getAvailability: (bookId: string) => BookAvailability
): LibrarianBotResponse {
  const q = query.trim();
  const lower = q.toLowerCase();

  // Policy / Borrowing / Queue questions
  if (
    lower.includes("pinjam") ||
    lower.includes("antre") ||
    lower.includes("durasi") ||
    lower.includes("kembali") ||
    lower.includes("cara") ||
    lower.includes("tersedia")
  ) {
    const matchedBooks = findMatchingBooks(books, q).slice(0, 2);
    if (matchedBooks.length > 0 && !lower.includes("bagaimana cara")) {
      const details = matchedBooks
        .map((b) => {
          const av = getAvailability(b.id);
          const zone = getBookShelfZone(b.category);
          return `• "${b.title}" (${b.author}): ${
            av.availableCopies > 0
              ? `${av.availableCopies}/${av.totalCopies} eksemplar tersedia untuk dipinjam langsung 7 hari`
              : `Sedang penuh (0/${av.totalCopies}), antrean saat ini ${av.queueCount} orang`
          }. Lokasi fisik: ${zone.zoneName}.`;
        })
        .join("\n");

      return {
        text: `Berikut status koleksi yang Anda tanyakan:\n${details}`,
        links: matchedBooks.map((b) => ({
          label: `Buka "${b.title}"`,
          href: `/buku/${b.id}`,
          badge:
            getAvailability(b.id).availableCopies > 0 ? "Tersedia" : "Antre",
        })),
        canEscalate: true,
      };
    }

    return {
      text: "Di Kicchiev, setiap peminjaman berlaku otomatis selama 7 hari (akses PDF Reader & Audiobook jika tersedia). Jika semua eksemplar sedang dipinjam, Anda bisa masuk daftar antrean dan sistem akan meng-ACC otomatis begitu ada eksemplar yang kembali. Notifikasi pengingat pengembalian juga dikirim menjelang batas 7 hari.",
      links: [
        { label: "Jelajahi Katalog Buku", href: "/katalog" },
        { label: "Cek Rak & Notifikasi Saya", href: "/rak-saya" },
      ],
      canEscalate: false,
    };
  }

  // 3D Map / Physical Library questions
  if (
    lower.includes("peta") ||
    lower.includes("3d") ||
    lower.includes("lokasi") ||
    lower.includes("lantai") ||
    lower.includes("rak") ||
    lower.includes("denah")
  ) {
    return {
      text: "Perpustakaan fisik Kicchiev memiliki Lobby & Meja Pustakawan di pintu masuk, Zona A (Sastra, Sejarah & Budaya) di sayap kiri, Zona B (Teknologi, Sains & Filsafat) di sayap kanan, Zona C & Pojok Audiobook di sayap belakang kiri, Area Baca Tengah, serta Dinding Pameran Galeri Arsip di sisi belakang. Anda bisa berjalan langsung menggunakan Peta Virtual 3D!",
      links: [
        { label: "Buka Peta Virtual 3D", href: "/peta-3d", badge: "3D" },
        { label: "Lihat Katalog Galeri", href: "/galeri" },
      ],
      canEscalate: true,
    };
  }

  // Gallery / Photo / Historical image questions
  const isGalleryIntent =
    lower.includes("foto") ||
    lower.includes("galeri") ||
    lower.includes("gallery") ||
    lower.includes("gambar") ||
    lower.includes("citra") ||
    lower.includes("arsip") ||
    lower.includes("bersejarah");

  const matchedGallery = findMatchingGallery(galleryItems, q);
  if (isGalleryIntent || (matchedGallery.length > 0 && matchedGallery.length <= 4)) {
    const keywords = extractKeywords(q);
    const items =
      matchedGallery.length > 0
        ? matchedGallery.slice(0, 3)
        : galleryItems.slice(0, 3);
    const summary = items
      .map(
        (g) =>
          `• [${g.callNumber}] ${g.title} (${g.yearLabel}, ${
            g.era === "bersejarah" ? "Arsip Bersejarah" : "Terbaru"
          }) — oleh ${g.creator}`
      )
      .join("\n");

    return {
      text:
        matchedGallery.length > 0
          ? `Saya menemukan ${matchedGallery.length} koleksi di Katalog Galeri yang relevan dengan "${q}":\n${summary}`
          : `Berikut beberapa koleksi foto, gambar, dan citra diam di Katalog Galeri Kicchiev:\n${summary}`,
      links: [
        {
          label: "Buka Katalog Galeri Lengkap",
          href:
            matchedGallery.length > 0 && keywords.length > 0
              ? `/galeri?q=${encodeURIComponent(keywords[0])}`
              : "/galeri",
          badge: `${items.length} item`,
        },
        { label: "Lihat Pameran di Peta 3D", href: "/peta-3d?zona=galeri" },
      ],
      canEscalate: true,
    };
  }

  // Audiobook intent
  if (lower.includes("audio") || lower.includes("suara") || lower.includes("dengar")) {
    const audioBooks = books.filter((b) => b.hasAudiobook).slice(0, 3);
    return {
      text: `Kicchiev memiliki ${books.filter((b) => b.hasAudiobook).length} koleksi buku dengan versi Audiobook lengkap beserta transkrip narasi. Berikut beberapa rekomendasinya:\n${audioBooks
        .map((b) => `• "${b.title}" — Narator: ${b.audiobook?.narrator || b.author}`)
        .join("\n")}`,
      links: [
        { label: "Filter Koleksi Audiobook", href: "/katalog?format=audiobook" },
        ...audioBooks.slice(0, 2).map((b) => ({
          label: b.title,
          href: `/buku/${b.id}`,
          badge: "Audiobook",
        })),
      ],
      canEscalate: true,
    };
  }

  // General catalog search across books & gallery
  const bookMatches = findMatchingBooks(books, q).slice(0, 3);
  const galMatches = findMatchingGallery(galleryItems, q).slice(0, 2);

  if (bookMatches.length > 0 || galMatches.length > 0) {
    const parts: string[] = [];
    const links: BotSuggestionLink[] = [];

    if (bookMatches.length > 0) {
      parts.push(
        `Koleksi Buku terkait:\n` +
          bookMatches
            .map((b) => {
              const av = getAvailability(b.id);
              const zone = getBookShelfZone(b.category);
              return `• "${b.title}" oleh ${b.author} (${b.year}) — ${
                av.availableCopies > 0
                  ? `${av.availableCopies}/${av.totalCopies} tersedia`
                  : `Antre (${av.queueCount})`
              } • ${zone.zoneName}`;
            })
            .join("\n")
      );
      for (const b of bookMatches) {
        const av = getAvailability(b.id);
        links.push({
          label: b.title,
          href: `/buku/${b.id}`,
          badge: av.availableCopies > 0 ? "Tersedia" : "Antre",
        });
      }
    }

    if (galMatches.length > 0) {
      parts.push(
        `Koleksi Galeri terkait:\n` +
          galMatches
            .map((g) => `• [${g.callNumber}] ${g.title} (${g.yearLabel})`)
            .join("\n")
      );
      links.push({
        label: "Lihat di Katalog Galeri",
        href: `/galeri?q=${encodeURIComponent(q)}`,
      });
    }

    return {
      text: parts.join("\n\n"),
      links,
      canEscalate: true,
    };
  }

  return {
    text: `Maaf, saya belum menemukan kecocokan langsung di katalog untuk "${q}". Anda dapat mencoba kata kunci yang lebih singkat (mis. judul, nama pengarang, "batavia", "kopi", atau "audiobook"), atau langsung kirim pertanyaan spesifik Anda melalui formulir "Kirim Pesan ke Pustakawan" di samping agar Admin membantu secara langsung.`,
    links: [
      { label: "Buka Katalog Buku", href: "/katalog" },
      { label: "Buka Katalog Galeri", href: "/galeri" },
    ],
    canEscalate: true,
  };
}
