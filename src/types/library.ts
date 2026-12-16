export type CoverPattern =
  | "arch"
  | "botanical"
  | "geometric"
  | "celestial"
  | "wave"
  | "grid";

export interface BookChapter {
  title: string;
  paragraphs: string[];
}

export interface AudiobookTrack {
  title: string;
  durationSec: number;
  transcript: string;
}

export interface AudiobookInfo {
  narrator: string;
  durationLabel: string;
  audioSrc?: string;
  audioFileName?: string;
  audioDurationSec?: number;
  tracks: AudiobookTrack[];
}

export interface BookCoverTheme {
  bg: string;
  accent: string;
  ink: string;
  pattern: CoverPattern;
}

export interface Book {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  year: number;
  eisbn: string;
  category: string;
  pages: number;
  language: string;
  totalCopies: number;
  synopsis: string;
  pdfUrl: string;
  featured: boolean;
  hasAudiobook: boolean;
  audiobook?: AudiobookInfo;
  coverImage?: string;
  coverTheme: BookCoverTheme;
  chapters: BookChapter[];
}

export interface NewBookInput {
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  year: number;
  eisbn: string;
  category: string;
  pages: number;
  language: string;
  totalCopies: number;
  synopsis: string;
  hasAudiobook: boolean;
  narrator?: string;
  durationLabel?: string;
  audioScript?: string;
  audioSrc?: string;
  audioFileName?: string;
  audioDurationSec?: number;
  coverImage?: string;
  coverBg?: string;
  coverPattern?: CoverPattern;
}

export type UserRole = "user" | "admin";

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  avatarInitials: string;
  joinedAt: number;
}

export type LoanStatus = "active" | "returned" | "expired";

export interface Loan {
  id: string;
  bookId: string;
  userId: string;
  copyNumber: number;
  borrowedAt: number;
  expiresAt: number;
  returnedAt?: number;
  status: LoanStatus;
  fromQueue: boolean;
}

export interface QueueEntry {
  id: string;
  bookId: string;
  userId: string;
  joinedAt: number;
}

export type RatingValue = 1 | 2 | 3 | 4 | 5;

export interface Review {
  id: string;
  bookId: string;
  userId: string;
  userName: string;
  rating: RatingValue;
  ratingLabel: string;
  title: string;
  comment: string;
  createdAt: number;
  verifiedBorrower: boolean;
  helpfulUserIds: string[];
}

export type NotificationType =
  | "queue_acc"
  | "loan_expired"
  | "loan_started"
  | "return_reminder"
  | "book_returned"
  | "queue_joined"
  | "librarian_reply"
  | "admin_librarian_question"
  | "admin_low_stock"
  | "admin_loan_activity"
  | "admin_loan_overdue"
  | "admin_new_review"
  | "admin_user_report"
  | "admin_security_alert"
  | "info";

export type NotificationSeverity = "info" | "warning" | "alert";

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  bookId: string;
  bookTitle: string;
  message: string;
  createdAt: number;
  read: boolean;
  linkUrl?: string;
  severity?: NotificationSeverity;
  metaKey?: string;
}

export type GalleryMediaType = "foto" | "gambar" | "citra-diam";
export type GalleryEra = "bersejarah" | "terbaru";
export type GalleryArtworkMotif =
  | "batavia-harbor"
  | "botanical-plate"
  | "archipelago-map"
  | "observatory-dome"
  | "reading-pavilion"
  | "spice-vessel";

export interface GalleryItem {
  id: string;
  title: string;
  creator: string;
  mediaType: GalleryMediaType;
  era: GalleryEra;
  yearLabel: string;
  yearNumeric: number;
  category: string;
  location: string;
  formatSpec: string;
  sourceArchive: string;
  callNumber: string;
  rights: string;
  description: string;
  bibliographicNotes: string;
  imageSrc?: string;
  artworkMotif?: GalleryArtworkMotif;
  palette?: {
    bg: string;
    accent: string;
    ink: string;
  };
  createdAt: number;
}

export interface NewGalleryInput {
  title: string;
  creator: string;
  mediaType: GalleryMediaType;
  era: GalleryEra;
  yearLabel: string;
  yearNumeric: number;
  category: string;
  location: string;
  formatSpec: string;
  sourceArchive: string;
  callNumber: string;
  rights: string;
  description: string;
  bibliographicNotes: string;
  imageSrc?: string;
  artworkMotif?: GalleryArtworkMotif;
}

export type LibrarianTicketCategory =
  | "Referensi Koleksi"
  | "Peminjaman & Antrean"
  | "Galeri & Arsip"
  | "Laporan Pengguna"
  | "Keamanan & Akun";

export type LibrarianTicketStatus = "menunggu" | "dibalas" | "selesai";

export interface LibrarianTicketReply {
  adminName: string;
  message: string;
  repliedAt: number;
}

export interface LibrarianTicket {
  id: string;
  userId: string | null;
  senderName: string;
  senderEmail: string;
  category: LibrarianTicketCategory;
  subject: string;
  message: string;
  relatedItemTitle?: string;
  status: LibrarianTicketStatus;
  createdAt: number;
  reply?: LibrarianTicketReply;
}

export interface NewLibrarianTicketInput {
  senderName: string;
  senderEmail: string;
  category: LibrarianTicketCategory;
  subject: string;
  message: string;
  relatedItemTitle?: string;
}

export interface FailedLoginRecord {
  count: number;
  lastAttemptAt: number;
}

export interface LibraryState {
  version: number;
  books: Book[];
  users: UserAccount[];
  currentUserId: string | null;
  loans: Loan[];
  queues: QueueEntry[];
  reviews: Review[];
  notifications: NotificationItem[];
  galleryItems: GalleryItem[];
  librarianTickets: LibrarianTicket[];
  failedLoginAttempts: Record<string, FailedLoginRecord>;
}

export interface BookAvailability {
  totalCopies: number;
  activeCount: number;
  availableCopies: number;
  queueCount: number;
  activeLoans: Loan[];
  queueEntries: QueueEntry[];
  soonestReturnAt: number | null;
}

export interface BookRatingStats {
  average: number;
  count: number;
  distribution: Record<RatingValue, number>;
}

export interface UserBookStatus {
  kind: "active_loan" | "queued" | "expired_loan" | "none";
  activeLoan?: Loan;
  queuePosition?: number;
  queueEntry?: QueueEntry;
  latestExpiredLoan?: Loan;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: "mint" | "choco" | "alert";
}
