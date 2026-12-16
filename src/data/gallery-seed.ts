import type {
  GalleryItem,
  LibrarianTicket,
  NotificationItem,
} from "@/types/library";

const DAY = 24 * 60 * 60 * 1000;

export function createSeedGalleryItems(now: number): GalleryItem[] {
  return [
    {
      id: "gal-dermaga-sunda-1924",
      title: "Dermaga Sunda Kelapa & Perahu Pinisi di Kala Senja",
      creator: "Studio Fotografi Hindia Timur (Atribusi: H. van der Meer)",
      mediaType: "foto",
      era: "bersejarah",
      yearLabel: "c. 1924",
      yearNumeric: 1924,
      category: "Sejarah Kota & Maritim",
      location: "Pelabuhan Sunda Kelapa, Batavia (Jakarta Utara)",
      formatSpec: "Cetakan perak gelatin dari pelat negatif kaca • 2800 × 2100 px",
      sourceArchive: "Koleksi Arsip Maritim Kicchiev — Seri Pelabuhan Nusantara",
      callNumber: "ARC-FOT-1924-001",
      rights: "Domain Publik (Arsip Bersejarah)",
      description:
        "Rekaman visual aktivitas bongkar muat rempah dan kayu di dermaga tua Sunda Kelapa dengan deretan tiang layar pinisi serta gudang pelabuhan beratap genteng.",
      bibliographicNotes:
        "Merupakan pelat ke-14 dalam album dokumentasi perdagangan maritim Batavia tahun 1924. Tercatat pada katalog pameran Arsip Kota Lama No. 42.",
      artworkMotif: "batavia-harbor",
      palette: { bg: "#5B4A41", accent: "#AEDDBB", ink: "#F7FBF8" },
      createdAt: now - 30 * DAY,
    },
    {
      id: "gal-flora-bogor-1898",
      title: "Pelat Ilustrasi Botani: Anggrek Bulan & Paku Tropika",
      creator: "R. Soekarno & Kebun Raya Buitenzorg",
      mediaType: "gambar",
      era: "bersejarah",
      yearLabel: "1898",
      yearNumeric: 1898,
      category: "Botani & Sains Alam",
      location: "Kebun Raya Bogor, Jawa Barat",
      formatSpec: "Litografi cat air di atas kertas kapas • 2200 × 2800 px",
      sourceArchive: "Herbarium & Pustaka Flora Tropika Kicchiev",
      callNumber: "ARC-GMB-1898-019",
      rights: "Domain Publik (Koleksi Herbarium)",
      description:
        "Gambar ilmiah detail anatomi kelopak, akar udara, dan spora paku endemik Jawa Barat yang dibuat untuk panduan taksonomi abad ke-19.",
      bibliographicNotes:
        "Direproduksi dari lembaran folio 'Icones Bogorienses' jilid II. Dilengkapi catatan latin nama spesies dan tanggal pengumpulan spesimen.",
      artworkMotif: "botanical-plate",
      palette: { bg: "#2F4A39", accent: "#AEDDBB", ink: "#F7FBF8" },
      createdAt: now - 28 * DAY,
    },
    {
      id: "gal-peta-jalur-rempah-1780",
      title: "Citra Rekonstruksi Peta Jalur Pelayaran Rempah Maluku",
      creator: "Atelier Kartografi Nusantara",
      mediaType: "citra-diam",
      era: "bersejarah",
      yearLabel: "c. 1780 (Restorasi Digital 2024)",
      yearNumeric: 1780,
      category: "Kartografi & Sejarah",
      location: "Kepulauan Banda & Ternate, Maluku",
      formatSpec: "Citra pindaian resolusi tinggi • 3200 × 2200 px • TIFF/PNG Arsip",
      sourceArchive: "Balai Restorasi Peta & Naskah Kuno Kicchiev",
      callNumber: "ARC-CTR-1780-007",
      rights: "CC BY-NC 4.0 • Arsip Kicchiev",
      description:
        "Citra diam hasil restorasi digital atas peta laut abad ke-18 yang memperlihatkan arah angin muson, titik pelabuhan dagang pala, dan garis lintang pelayaran.",
      bibliographicNotes:
        "Direferensikan dalam buku 'Jejak Rempah di Kepulauan Timur'. Menggabungkan anotasi arah mata angin kompas kuno dan legenda pelabuhan.",
      artworkMotif: "archipelago-map",
      palette: { bg: "#6B5850", accent: "#AEDDBB", ink: "#F7FBF8" },
      createdAt: now - 24 * DAY,
    },
    {
      id: "gal-observatorium-bosscha-1931",
      title: "Kubah Teropong Ganda Observatorium Lembang",
      creator: "Koleksi Dokumentasi Astronomi Hindia",
      mediaType: "foto",
      era: "bersejarah",
      yearLabel: "1931",
      yearNumeric: 1931,
      category: "Sains & Arsitektur",
      location: "Lembang, Bandung, Jawa Barat",
      formatSpec: "Foto monokrom sepia • 2600 × 1950 px",
      sourceArchive: "Arsip Sains & Teknologi Tropis Kicchiev",
      callNumber: "ARC-FOT-1931-012",
      rights: "Domain Publik",
      description:
        "Potret bersejarah kubah pengamatan langit selatan di dataran tinggi Lembang sesaat setelah pemasangan teleskop refraktor ganda Zeiss.",
      bibliographicNotes:
        "Tercatat dalam laporan pengamatan bintang ganda ekuator tahun 1931. Disandingkan sebagai materi pelengkap koleksi 'Kosmologi Langit Tropis'.",
      artworkMotif: "observatory-dome",
      palette: { bg: "#3F4957", accent: "#AEDDBB", ink: "#F7FBF8" },
      createdAt: now - 20 * DAY,
    },
    {
      id: "gal-paviliun-baca-kicchiev-2026",
      title: "Interior Ruang Baca Utama & Pencahayaan Alami Kicchiev",
      creator: "Nadia Hartono (Dokumentasi Arsitektur)",
      mediaType: "foto",
      era: "terbaru",
      yearLabel: "2026",
      yearNumeric: 2026,
      category: "Arsitektur & Ruang Baca",
      location: "Gedung Perpustakaan Kicchiev, Lantai 1",
      formatSpec: "Fotografi digital full-frame • 4000 × 2667 px",
      sourceArchive: "Dokumentasi Resmi Gedung Kicchiev",
      callNumber: "KIC-FOT-2026-104",
      rights: "Hak Cipta © 2026 Kicchiev",
      description:
        "Foto terbaru suasana ruang baca tengah dengan meja kayu ek hangat, jendela lengkung tinggi, dan rak buku berdesain terbuka yang menjadi acuan Peta Virtual 3D.",
      bibliographicNotes:
        "Diambil pada jam baca pagi untuk dokumentasi profil gedung dan referensi tata letak zona pada fitur Jelajah 3D.",
      artworkMotif: "reading-pavilion",
      palette: { bg: "#385742", accent: "#AEDDBB", ink: "#F7FBF8" },
      createdAt: now - 6 * DAY,
    },
    {
      id: "gal-ilustrasi-kriya-rempah-2025",
      title: "Studi Ilustrasi Digital: Wadah Keramik & Motif Tenun Timur",
      creator: "Studio Rupa Kicchiev",
      mediaType: "gambar",
      era: "terbaru",
      yearLabel: "2025",
      yearNumeric: 2025,
      category: "Desain & Seni Kriya",
      location: "Yogyakarta & Nusa Tenggara Timur",
      formatSpec: "Ilustrasi vektor & tekstur cat digital • 3000 × 3000 px",
      sourceArchive: "Koleksi Kurasi Desain Nusantara Kicchiev",
      callNumber: "KIC-GMB-2025-088",
      rights: "CC BY 4.0 • Studio Rupa Kicchiev",
      description:
        "Karya gambar kontemporer yang memadukan geometris motif tenun ikat dengan siluet guci penyimpanan tradisional dalam palet warna choco dan sage.",
      bibliographicNotes:
        "Bagian dari pameran seni buku dan tipografi editorial tahun 2025 yang mendampingi terbitan 'Tipografi Editorial Indonesia'.",
      artworkMotif: "spice-vessel",
      palette: { bg: "#4A3C36", accent: "#AEDDBB", ink: "#F7FBF8" },
      createdAt: now - 4 * DAY,
    },
    {
      id: "gal-citra-mikrofilm-koran-1952",
      title: "Citra Diam Lembar Halaman Depan Buletin Literasi Rakyat",
      creator: "Unit Digitalisasi Naskah Kicchiev",
      mediaType: "citra-diam",
      era: "bersejarah",
      yearLabel: "1952",
      yearNumeric: 1952,
      category: "Pers & Literasi",
      location: "Jakarta & Bandung",
      formatSpec: "Citra diam pindaian mikrofilm 600 DPI • 2400 × 3200 px",
      sourceArchive: "Arsip Terbitan Berkala Nasional Kicchiev",
      callNumber: "ARC-CTR-1952-031",
      rights: "Domain Publik / Pendidikan",
      description:
        "Citra diam hasil alih media dari mikrofilm terbitan tahun 1952 yang memuat esai tentang pentingnya taman bacaan masyarakat di kota-kota pelabuhan.",
      bibliographicNotes:
        "Nomor edisi Tahun II No. 18 (Oktober 1952). Dikurasi sebagai referensi sejarah gerakan perpustakaan rakyat Indonesia.",
      artworkMotif: "reading-pavilion",
      palette: { bg: "#62534B", accent: "#D7E6DC", ink: "#F7FBF8" },
      createdAt: now - 14 * DAY,
    },
    {
      id: "gal-citra-langit-ekuator-2026",
      title: "Citra Diam Astrofotografi: Gugus Bintang Langit Khatulistiwa",
      creator: "Komunitas Langit Tropis & Tim Sains Kicchiev",
      mediaType: "citra-diam",
      era: "terbaru",
      yearLabel: "2026",
      yearNumeric: 2026,
      category: "Sains & Astronomi",
      location: "Timau, Nusa Tenggara Timur",
      formatSpec: "Citra diam susun eksposur panjang • 3840 × 2160 px",
      sourceArchive: "Koleksi Sains Terkini Kicchiev",
      callNumber: "KIC-CTR-2026-201",
      rights: "CC BY-NC 4.0 • Kicchiev",
      description:
        "Citra diam pengamatan langit malam terbaru dari kawasan pengamatan bebas polusi cahaya di Indonesia timur, menampakkan pita Bima Sakti dengan jelas.",
      bibliographicNotes:
        "Diambil menggunakan sensor monokrom berpendingin dengan filter H-alpha; digunakan sebagai materi visual pendukung seminar astronomi populer.",
      artworkMotif: "observatory-dome",
      palette: { bg: "#233342", accent: "#AEDDBB", ink: "#F7FBF8" },
      createdAt: now - 2 * DAY,
    },
  ];
}

export function createSeedLibrarianTickets(now: number): LibrarianTicket[] {
  return [
    {
      id: "ticket-seed-1",
      userId: "user-nadia",
      senderName: "Nadia Kusuma",
      senderEmail: "nadia@kicchiev.id",
      category: "Galeri & Arsip",
      subject: "Sumber sitasi untuk Foto Dermaga Sunda Kelapa 1924",
      message:
        "Halo Pustakawan, apakah foto bersejarah Dermaga Sunda Kelapa (ARC-FOT-1924-001) boleh dikutip untuk lampiran tugas sejarah arsitektur kota?",
      relatedItemTitle: "Dermaga Sunda Kelapa & Perahu Pinisi di Kala Senja",
      status: "dibalas",
      createdAt: now - 3 * DAY,
      reply: {
        adminName: "Admin Kicchiev",
        message:
          "Halo Nadia! Koleksi ARC-FOT-1924-001 berstatus Domain Publik sehingga bebas dikutip untuk karya ilmiah. Cantumkan nomor panggil ARC-FOT-1924-001 dan sumber 'Koleksi Arsip Maritim Kicchiev' pada daftar pustaka Anda.",
        repliedAt: now - 2 * DAY,
      },
    },
    {
      id: "ticket-seed-2",
      userId: "user-bima",
      senderName: "Bima Pratama",
      senderEmail: "bima@kicchiev.id",
      category: "Referensi Koleksi",
      subject: "Rekomendasi buku lanjutan setelah Arsitektur Web Modern",
      message:
        "Saya sedang meminjam Arsitektur Web Modern. Apakah ada koleksi tambahan tentang AI atau desain sistem di rak fisik lantai 1?",
      relatedItemTitle: "Arsitektur Web Modern",
      status: "menunggu",
      createdAt: now - 12 * 60 * 60 * 1000,
    },
  ];
}

export function createSeedAdminNotifications(now: number): NotificationItem[] {
  return [
    {
      id: "notif-admin-1",
      userId: "user-admin",
      type: "admin_librarian_question",
      bookId: "tanya-pustakawan",
      bookTitle: "Tanya Pustakawan • Bima Pratama",
      message:
        "Pertanyaan baru: \"Rekomendasi buku lanjutan setelah Arsitektur Web Modern\" menunggu balasan Anda.",
      createdAt: now - 12 * 60 * 60 * 1000,
      read: false,
      linkUrl: "/admin?tab=pesan",
      severity: "warning",
    },
    {
      id: "notif-admin-2",
      userId: "user-admin",
      type: "admin_low_stock",
      bookId: "arsitektur-web-modern",
      bookTitle: "Stok Eksemplar Habis • Arsitektur Web Modern",
      message:
        "Seluruh 2 eksemplar sedang dipinjam dan terdapat 2 pembaca dalam daftar antrean.",
      createdAt: now - 18 * 60 * 60 * 1000,
      read: false,
      linkUrl: "/buku/arsitektur-web-modern",
      severity: "warning",
    },
    {
      id: "notif-admin-3",
      userId: "user-admin",
      type: "admin_loan_overdue",
      bookId: "kosmologi-langit-tropis",
      bookTitle: "Pengingat Pengembalian • Kosmologi Langit Tropis",
      message:
        "Pinjaman Citra Lestari (Copy #1) akan berakhir dalam 24 jam. Sistem siap menutup akses otomatis jika belum dikembalikan.",
      createdAt: now - 6 * 60 * 60 * 1000,
      read: false,
      linkUrl: "/admin?tab=ringkasan",
      severity: "info",
    },
  ];
}
