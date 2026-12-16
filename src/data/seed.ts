import booksJson from "@/data/books-catalog.json";
import {
  createSeedAdminNotifications,
  createSeedGalleryItems,
  createSeedLibrarianTickets,
} from "@/data/gallery-seed";
import { LOAN_DURATION_MS, RATING_META } from "@/lib/format";
import type {
  Book,
  LibraryState,
  Loan,
  NotificationItem,
  QueueEntry,
  RatingValue,
  Review,
  UserAccount,
} from "@/types/library";

export const BOOKS_CATALOG: Book[] = booksJson as Book[];

export const CATEGORIES: string[] = [
  "Semua",
  ...Array.from(new Set(BOOKS_CATALOG.map((book) => book.category))),
];

export const STATE_VERSION = 3;
export const STORAGE_KEY = "kicchiev_library_v3";
export const LEGACY_STORAGE_KEY_V2 = "kicchiev_library_v2";

// Fixed reference timestamp so seed creation is deterministic across SSR & client hydration
export const SEED_BASE_TIME = 1797318000000; // ~2026-12-15
const BASE_TIME = SEED_BASE_TIME;
const DAY = 24 * 60 * 60 * 1000;

export const ADMIN_USER: UserAccount = {
  id: "user-admin",
  name: "Admin Kicchiev",
  username: "admin",
  email: "admin@kicchiev.id",
  password: "admin123",
  role: "admin",
  avatarInitials: "AK",
  joinedAt: BASE_TIME - 120 * DAY,
};

export const DEMO_USERS: UserAccount[] = [
  {
    id: "user-nadia",
    name: "Nadia Kusuma",
    username: "nadia",
    email: "nadia@kicchiev.id",
    password: "kicchiev123",
    role: "user",
    avatarInitials: "NK",
    joinedAt: BASE_TIME - 90 * DAY,
  },
  {
    id: "user-bima",
    name: "Bima Pratama",
    username: "bima",
    email: "bima@kicchiev.id",
    password: "kicchiev123",
    role: "user",
    avatarInitials: "BP",
    joinedAt: BASE_TIME - 75 * DAY,
  },
  {
    id: "user-citra",
    name: "Citra Lestari",
    username: "citra",
    email: "citra@kicchiev.id",
    password: "kicchiev123",
    role: "user",
    avatarInitials: "CL",
    joinedAt: BASE_TIME - 60 * DAY,
  },
  {
    id: "user-raka",
    name: "Raka Wijaya",
    username: "raka",
    email: "raka@kicchiev.id",
    password: "kicchiev123",
    role: "user",
    avatarInitials: "RW",
    joinedAt: BASE_TIME - 45 * DAY,
  },
];

function createSeedLoans(now: number): Loan[] {
  return [
    // 1. senja-di-pelabuhan-sunda (3 copies -> 2 active, 1 available)
    {
      id: "loan-seed-1",
      bookId: "senja-di-pelabuhan-sunda",
      userId: "user-nadia",
      copyNumber: 1,
      borrowedAt: now - 2 * DAY,
      expiresAt: now + 5 * DAY,
      status: "active",
      fromQueue: false,
    },
    {
      id: "loan-seed-2",
      bookId: "senja-di-pelabuhan-sunda",
      userId: "user-bima",
      copyNumber: 2,
      borrowedAt: now - 1 * DAY,
      expiresAt: now + 6 * DAY,
      status: "active",
      fromQueue: false,
    },
    // 2. arsitektur-web-modern (2 copies -> FULL 0/2, Nadia #1 in queue)
    {
      id: "loan-seed-3",
      bookId: "arsitektur-web-modern",
      userId: "user-bima",
      copyNumber: 1,
      borrowedAt: now - 5 * DAY,
      expiresAt: now + 2 * DAY,
      status: "active",
      fromQueue: false,
    },
    {
      id: "loan-seed-4",
      bookId: "arsitektur-web-modern",
      userId: "user-citra",
      copyNumber: 2,
      borrowedAt: now - 3 * DAY,
      expiresAt: now + 4 * DAY,
      status: "active",
      fromQueue: false,
    },
    // 3. jejak-rempah-maluku (2 copies -> FULL 0/2)
    {
      id: "loan-seed-5",
      bookId: "jejak-rempah-maluku",
      userId: "user-bima",
      copyNumber: 1,
      borrowedAt: now - 4 * DAY,
      expiresAt: now + 3 * DAY,
      status: "active",
      fromQueue: false,
    },
    {
      id: "loan-seed-6",
      bookId: "jejak-rempah-maluku",
      userId: "user-raka",
      copyNumber: 2,
      borrowedAt: now - 2 * DAY,
      expiresAt: now + 5 * DAY,
      status: "active",
      fromQueue: false,
    },
    // 4. kosmologi-langit-tropis (1 copy -> FULL 0/1)
    {
      id: "loan-seed-7",
      bookId: "kosmologi-langit-tropis",
      userId: "user-citra",
      copyNumber: 1,
      borrowedAt: now - 6 * DAY,
      expiresAt: now + 1 * DAY,
      status: "active",
      fromQueue: false,
    },
    // 5. arsip-batavia-dan-kota-tua (1 copy -> FULL 0/1)
    {
      id: "loan-seed-8",
      bookId: "arsip-batavia-dan-kota-tua",
      userId: "user-bima",
      copyNumber: 1,
      borrowedAt: now - 3 * DAY,
      expiresAt: now + 4 * DAY,
      status: "active",
      fromQueue: false,
    },
    // 6. psikologi-kebiasaan-baik (2 copies -> FULL 0/2)
    {
      id: "loan-seed-9",
      bookId: "psikologi-kebiasaan-baik",
      userId: "user-citra",
      copyNumber: 1,
      borrowedAt: now - 4 * DAY,
      expiresAt: now + 3 * DAY,
      status: "active",
      fromQueue: false,
    },
    {
      id: "loan-seed-10",
      bookId: "psikologi-kebiasaan-baik",
      userId: "user-raka",
      copyNumber: 2,
      borrowedAt: now - 1 * DAY,
      expiresAt: now + 6 * DAY,
      status: "active",
      fromQueue: false,
    },
    // 7. Partial loans on multi-copy books so user sees varied copy counts
    {
      id: "loan-seed-11",
      bookId: "seni-fokus-di-era-bising",
      userId: "user-raka",
      copyNumber: 1,
      borrowedAt: now - 2 * DAY,
      expiresAt: now + 5 * DAY,
      status: "active",
      fromQueue: false,
    },
    {
      id: "loan-seed-12",
      bookId: "tipografi-editorial-indonesia",
      userId: "user-citra",
      copyNumber: 1,
      borrowedAt: now - 1 * DAY,
      expiresAt: now + 6 * DAY,
      status: "active",
      fromQueue: false,
    },
    // 8. One historical expired loan for Nadia so "Riwayat & Kedaluwarsa" is populated
    {
      id: "loan-seed-13",
      bookId: "catatan-kopi-gayo",
      userId: "user-nadia",
      copyNumber: 2,
      borrowedAt: now - 16 * DAY,
      expiresAt: now - 9 * DAY,
      status: "expired",
      fromQueue: false,
    },
  ];
}

function createSeedQueues(now: number): QueueEntry[] {
  return [
    {
      id: "queue-seed-1",
      bookId: "arsitektur-web-modern",
      userId: "user-nadia",
      joinedAt: now - 2 * DAY,
    },
    {
      id: "queue-seed-2",
      bookId: "arsitektur-web-modern",
      userId: "user-raka",
      joinedAt: now - 1 * DAY,
    },
    {
      id: "queue-seed-3",
      bookId: "jejak-rempah-maluku",
      userId: "user-citra",
      joinedAt: now - 3 * DAY,
    },
    {
      id: "queue-seed-4",
      bookId: "kosmologi-langit-tropis",
      userId: "user-bima",
      joinedAt: now - 4 * DAY,
    },
    {
      id: "queue-seed-5",
      bookId: "kosmologi-langit-tropis",
      userId: "user-raka",
      joinedAt: now - 2 * DAY,
    },
    {
      id: "queue-seed-6",
      bookId: "arsip-batavia-dan-kota-tua",
      userId: "user-citra",
      joinedAt: now - 1 * DAY,
    },
    {
      id: "queue-seed-7",
      bookId: "psikologi-kebiasaan-baik",
      userId: "user-bima",
      joinedAt: now - 12 * 60 * 60 * 1000,
    },
  ];
}

function makeReview(
  id: string,
  bookId: string,
  userId: string,
  userName: string,
  rating: RatingValue,
  title: string,
  comment: string,
  createdAt: number,
  verifiedBorrower: boolean,
  helpfulUserIds: string[] = []
): Review {
  return {
    id,
    bookId,
    userId,
    userName,
    rating,
    ratingLabel: RATING_META[rating].label,
    title,
    comment,
    createdAt,
    verifiedBorrower,
    helpfulUserIds,
  };
}

function createSeedReviews(now: number): Review[] {
  return [
    makeReview(
      "rev-1",
      "senja-di-pelabuhan-sunda",
      "user-citra",
      "Citra Lestari",
      5,
      "Atmosfer pelabuhan terasa hidup sekali",
      "Narasi Ayu Larasati membawa saya seolah duduk langsung di dermaga Sunda Kelapa saat sore. Detail arsip mercusuarnya terasa otentik dan alurnya mengalir hangat.",
      now - 5 * DAY,
      true,
      ["user-nadia", "user-bima"]
    ),
    makeReview(
      "rev-2",
      "senja-di-pelabuhan-sunda",
      "user-raka",
      "Raka Wijaya",
      4,
      "Sastra sejarah yang tenang dan puitis",
      "Cocok dibaca perlahan di akhir pekan. Tempo di bab awal agak pelan, tetapi begitu masuk bagian peta pelayaran ceritanya langsung mengikat.",
      now - 8 * DAY,
      true,
      ["user-citra"]
    ),
    makeReview(
      "rev-3",
      "arsitektur-web-modern",
      "user-bima",
      "Bima Pratama",
      5,
      "Referensi wajib untuk pengembang aplikasi Next.js",
      "Penjelasan tentang caching berlapis dan pemisahan komponen server-klien sangat mudah dipahami. Diagram konseptualnya langsung bisa diterapkan di proyek tim.",
      now - 3 * DAY,
      true,
      ["user-nadia", "user-raka"]
    ),
    makeReview(
      "rev-4",
      "arsitektur-web-modern",
      "user-citra",
      "Citra Lestari",
      5,
      "Bahasa teknisnya renyah dan tidak bertele-tele",
      "Jarang menemukan buku teknologi berbahasa Indonesia yang membahas observabilitas sedalam ini tanpa terasa kaku. Pantas saja daftar antreannya cepat penuh.",
      now - 2 * DAY,
      true,
      ["user-bima"]
    ),
    makeReview(
      "rev-5",
      "arsitektur-web-modern",
      "user-raka",
      "Raka Wijaya",
      4,
      "Padat contoh kasus nyata",
      "Sangat membantu memahami strategi skalabilitas. Akan lebih seru lagi kalau di edisi berikutnya ada studi kasus optimasi gambar skala besar.",
      now - 10 * DAY,
      false
    ),
    makeReview(
      "rev-6",
      "jejak-rempah-maluku",
      "user-nadia",
      "Nadia Kusuma",
      5,
      "Membuka mata tentang sejarah maritim timur Indonesia",
      "Riset sejarahnya kuat namun diceritakan dengan bahasa yang ramah bagi pembaca umum. Bagian tentang kota pelabuhan kosmopolitan di Banda sangat memukau.",
      now - 12 * DAY,
      true,
      ["user-citra", "user-bima"]
    ),
    makeReview(
      "rev-7",
      "jejak-rempah-maluku",
      "user-raka",
      "Raka Wijaya",
      4,
      "Kaya kutipan sumber primer",
      "Buku yang sangat bernilai untuk memahami jalur perdagangan pala dan cengkih. Peta jalur pelayarannya membantu membayangkan skala perjalanan kala itu.",
      now - 4 * DAY,
      true
    ),
    makeReview(
      "rev-8",
      "ekonomi-kreator-lokal",
      "user-bima",
      "Bima Pratama",
      4,
      "Realistis untuk studio indie di Indonesia",
      "Tidak menjual janji cepat kaya. Bab mengenai diversifikasi pemasukan dan pencatatan arus kas sangat relevan untuk kreator buku digital maupun desainer.",
      now - 7 * DAY,
      true,
      ["user-nadia"]
    ),
    makeReview(
      "rev-9",
      "ekonomi-kreator-lokal",
      "user-citra",
      "Citra Lestari",
      3,
      "Bagus untuk pemula, bagian lanjutan agak singkat",
      "Konsep dasarnya rapi dan mudah dicerna. Bagi yang sudah menjalankan usaha dua tahun lebih, beberapa studi kasus terasa masih di permukaan.",
      now - 14 * DAY,
      false
    ),
    makeReview(
      "rev-10",
      "kosmologi-langit-tropis",
      "user-citra",
      "Citra Lestari",
      5,
      "Membuat saya ingin langsung menatap langit malam",
      "Penjelasan mengapa langit khatulistiwa istimewa ditulis dengan sangat jelas. Membaca bab eksoplanet sambil memakai PDF reader di mode gelap terasa pas sekali.",
      now - 3 * DAY,
      true,
      ["user-bima", "user-nadia"]
    ),
    makeReview(
      "rev-11",
      "kosmologi-langit-tropis",
      "user-nadia",
      "Nadia Kusuma",
      5,
      "Sains populer yang membumi",
      "Dr. Nadira Sekar berhasil menerjemahkan konsep spektrum cahaya dan metode transit menjadi cerita yang asyik diikuti bahkan tanpa latar belakang fisika.",
      now - 15 * DAY,
      true
    ),
    makeReview(
      "rev-12",
      "seni-fokus-di-era-bising",
      "user-raka",
      "Raka Wijaya",
      5,
      "Eksperimen 30 menit paginya langsung bekerja",
      "Setelah mencoba saran menjauhkan ponsel di pagi hari selama seminggu masa pinjam, saya berhasil menuntaskan dua buku sekaligus tanpa merasa lelah.",
      now - 2 * DAY,
      true,
      ["user-nadia"]
    ),
    makeReview(
      "rev-13",
      "seni-fokus-di-era-bising",
      "user-nadia",
      "Nadia Kusuma",
      4,
      "Ringan, hangat, dan praktis",
      "Bahasa Bagus Santoso seperti berbicara dengan teman diskusi. Sangat direkomendasikan buat siapa pun yang sering kehilangan fokus saat membaca.",
      now - 6 * DAY,
      true
    ),
    makeReview(
      "rev-14",
      "logika-sehari-hari",
      "user-bima",
      "Bima Pratama",
      4,
      "Membantu membaca berita dan grafik dengan kritis",
      "Contoh korelasi semu dan kesesatan berpikir diambil dari percakapan sehari-hari sehingga langsung terasa manfaatnya.",
      now - 9 * DAY,
      true
    ),
    makeReview(
      "rev-15",
      "logika-sehari-hari",
      "user-citra",
      "Citra Lestari",
      3,
      "Penuh latihan nalar yang menantang",
      "Isinya berbobot, walau beberapa latihan argumen membutuhkan pembacaan ulang agar benar-benar paham struktur premisnya.",
      now - 18 * DAY,
      false
    ),
    makeReview(
      "rev-16",
      "tipografi-editorial-indonesia",
      "user-citra",
      "Citra Lestari",
      5,
      "Inspirasi palet hangat dan tipografi editorial",
      "Pembahasan mengenai perpaduan huruf serif klasik dan aksen warna kontras pada halaman digital sangat menginspirasi proyek desain majalah kampus kami.",
      now - 1 * DAY,
      true,
      ["user-nadia", "user-raka"]
    ),
    makeReview(
      "rev-17",
      "tipografi-editorial-indonesia",
      "user-nadia",
      "Nadia Kusuma",
      5,
      "Memanjakan mata sekaligus penuh teori praktis",
      "Setiap aturan margin dan panjang baris dijelaskan alasannya dari sisi kenyamanan baca, bukan sekadar selera pribadi.",
      now - 11 * DAY,
      true
    ),
    makeReview(
      "rev-18",
      "kecerdasan-buatan-untuk-pustaka",
      "user-bima",
      "Bima Pratama",
      4,
      "Jembatan menarik antara dunia pustaka dan AI",
      "Membahas pencarian umum, metadata, serta etika kurasi dengan seimbang. Cocok untuk mahasiswa ilmu perpustakaan maupun pengembang sistem katalog.",
      now - 6 * DAY,
      true
    ),
    makeReview(
      "rev-19",
      "kecerdasan-buatan-untuk-pustaka",
      "user-raka",
      "Raka Wijaya",
      4,
      "Terstruktur rapi dan mudah diikuti",
      "Memberi gambaran jelas mengapa kurator manusia tetap berperan penting di tengah otomatisasi indeksasi.",
      now - 13 * DAY,
      false
    ),
    makeReview(
      "rev-20",
      "catatan-kopi-gayo",
      "user-nadia",
      "Nadia Kusuma",
      5,
      "Bacaan sore paling menenangkan",
      "Setiap esai terasa wangi seperti kopi seduh hangat. Selesai membaca dalam tiga hari masa pinjam dan rasanya ingin berkunjung ke Takengon.",
      now - 9 * DAY,
      true,
      ["user-citra"]
    ),
    makeReview(
      "rev-21",
      "catatan-kopi-gayo",
      "user-bima",
      "Bima Pratama",
      4,
      "Humanis dan penuh empati pada petani",
      "Tidak hanya membahas cita rasa, tetapi juga tantangan regenerasi petani muda dan perubahan iklim.",
      now - 20 * DAY,
      true
    ),
    makeReview(
      "rev-22",
      "arsip-batavia-dan-kota-tua",
      "user-bima",
      "Bima Pratama",
      5,
      "Rekonstruksi sejarah kota yang sangat detail",
      "Membaca transformasi jalur pos dan stasiun kereta api membuat saya melihat kawasan Kota Tua dengan sudut pandang yang jauh lebih kaya.",
      now - 2 * DAY,
      true
    ),
    makeReview(
      "rev-23",
      "arsip-batavia-dan-kota-tua",
      "user-citra",
      "Citra Lestari",
      2,
      "Terlalu padat istilah arsip bagi pembaca santai",
      "Informasinya sebenarnya sangat bagus, tetapi gaya bahasanya terasa cukup akademis dan berat jika dibaca tanpa catatan sejarah dasar.",
      now - 17 * DAY,
      false
    ),
    makeReview(
      "rev-24",
      "matematika-di-balik-musik",
      "user-raka",
      "Raka Wijaya",
      5,
      "Akhirnya mengerti hubungan fisika dan gamelan",
      "Laras slendro dan pelog dijelaskan lewat pendekatan rasio frekuensi yang jernih. Buku sains-seni favorit saya tahun ini.",
      now - 5 * DAY,
      true,
      ["user-nadia"]
    ),
    makeReview(
      "rev-25",
      "matematika-di-balik-musik",
      "user-nadia",
      "Nadia Kusuma",
      4,
      "Eksplorasi lintas disiplin yang menyegarkan",
      "Membuat rumus matematika terasa musikal dan dekat dengan budaya kita sendiri.",
      now - 16 * DAY,
      true
    ),
    makeReview(
      "rev-26",
      "psikologi-kebiasaan-baik",
      "user-citra",
      "Citra Lestari",
      5,
      "Aturan dua menitnya benar-benar realistis",
      "Berbeda dari buku motivasi yang muluk-muluk, Dr. Maya fokus pada rekayasa lingkungan kecil agar kita tidak bergantung pada semangat sesaat.",
      now - 3 * DAY,
      true
    ),
    makeReview(
      "rev-27",
      "psikologi-kebiasaan-baik",
      "user-raka",
      "Raka Wijaya",
      4,
      "Lembar refleksinya membantu evaluasi mingguan",
      "Bagian cara bangkit setelah hari yang terlewat sangat menenangkan dan tidak menghakimi pembaca.",
      now - 1 * DAY,
      true
    ),
    makeReview(
      "rev-28",
      "ilustrasi-botani-tropika",
      "user-nadia",
      "Nadia Kusuma",
      5,
      "Tips mencampur warna hijau tropisnya juara",
      "Panduan observasi tulang daun sebelum menggambar sangat membantu pemula cat air seperti saya.",
      now - 7 * DAY,
      true
    ),
    makeReview(
      "rev-29",
      "ilustrasi-botani-tropika",
      "user-citra",
      "Citra Lestari",
      4,
      "Mendorong kita lebih peka pada flora sekitar",
      "Ide membuat jurnal kebun pribadi sangat seru untuk kegiatan akhir pekan bersama keluarga.",
      now - 19 * DAY,
      false
    ),
    makeReview(
      "rev-30",
      "manajemen-keuangan-keluarga",
      "user-bima",
      "Bima Pratama",
      5,
      "Jernih, terukur, dan ramah keluarga muda",
      "Simulasi dana darurat dan pos kebahagiaan kecil membuat perencanaan anggaran terasa manusiawi dan tidak mengekang.",
      now - 6 * DAY,
      true
    ),
    makeReview(
      "rev-31",
      "manajemen-keuangan-keluarga",
      "user-nadia",
      "Nadia Kusuma",
      4,
      "Cocok sebagai pegangan awal tahun",
      "Penjelasan instrumen surat berharga negara dan pemisahan tujuan jangka waktu sangat mudah diikuti.",
      now - 12 * DAY,
      true
    ),
    makeReview(
      "rev-32",
      "panduan-literasi-karier-muda",
      "user-raka",
      "Raka Wijaya",
      5,
      "Membantu merapikan portofolio proyek kuliah",
      "Saran mendokumentasikan keputusan di balik proyek nyata jauh lebih masuk akal daripada sekadar menumpuk sertifikat.",
      now - 4 * DAY,
      true,
      ["user-bima"]
    ),
    makeReview(
      "rev-33",
      "panduan-literasi-karier-muda",
      "user-citra",
      "Citra Lestari",
      4,
      "Komunikasi kerja jarak jauh dibahas tuntas",
      "Bagian cara menulis ringkasan rapat sangat berguna bagi mahasiswa magang maupun tim remote.",
      now - 8 * DAY,
      true
    ),
  ];
}

function createSeedNotifications(now: number): NotificationItem[] {
  return [
    {
      id: "notif-seed-1",
      userId: "user-nadia",
      type: "loan_started",
      bookId: "senja-di-pelabuhan-sunda",
      bookTitle: "Senja di Pelabuhan Sunda",
      message: `Peminjaman Eksemplar #1 aktif selama 7 hari (hingga batas waktu otomatis). Selamat membaca!`,
      createdAt: now - 2 * DAY,
      read: true,
    },
    {
      id: "notif-seed-2",
      userId: "user-nadia",
      type: "loan_expired",
      bookId: "catatan-kopi-gayo",
      bookTitle: "Catatan dari Kebun Kopi Gayo",
      message: "Masa pinjam 7 hari telah berakhir. Akses PDF ditutup dan eksemplar dikembalikan ke katalog.",
      createdAt: now - 9 * DAY,
      read: false,
    },
    {
      id: "notif-seed-3",
      userId: "user-nadia",
      type: "info",
      bookId: "arsitektur-web-modern",
      bookTitle: "Arsitektur Web Modern",
      message: "Anda berada di posisi antrean #1. Anda akan langsung di-ACC saat ada eksemplar yang kembali.",
      createdAt: now - 2 * DAY,
      read: false,
    },
  ];
}

export function createInitialLibraryState(now: number = BASE_TIME): LibraryState {
  void LOAN_DURATION_MS;
  return {
    version: STATE_VERSION,
    books: BOOKS_CATALOG,
    users: [ADMIN_USER, ...DEMO_USERS],
    currentUserId: null,
    loans: createSeedLoans(now),
    queues: createSeedQueues(now),
    reviews: createSeedReviews(now),
    notifications: [
      ...createSeedAdminNotifications(now),
      ...createSeedNotifications(now),
    ],
    galleryItems: createSeedGalleryItems(now),
    librarianTickets: createSeedLibrarianTickets(now),
    failedLoginAttempts: {},
  };
}
