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
  | "info";

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  bookId: string;
  bookTitle: string;
  message: string;
  createdAt: number;
  read: boolean;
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
