import { SEED_BASE_TIME } from "@/data/seed";
import { LOAN_DURATION_MS, formatRemainingTime } from "@/lib/format";
import type {
  Book,
  BookAvailability,
  BookRatingStats,
  GalleryItem,
  LibraryState,
  Loan,
  NotificationItem,
  RatingValue,
  Review,
  UserBookStatus,
} from "@/types/library";

export const ADMIN_USER_ID = "user-admin";
const RETURN_REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000;

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return base || "koleksi-kicchiev";
}

export function getBookFromList(books: Book[], bookId: string): Book | undefined {
  return books.find((b) => b.id === bookId);
}

export function findLowestAvailableCopy(
  book: Book,
  activeLoans: Loan[]
): number | null {
  const used = new Set(activeLoans.map((l) => l.copyNumber));
  for (let i = 1; i <= book.totalCopies; i++) {
    if (!used.has(i)) return i;
  }
  return null;
}

export function reconcileState(
  state: LibraryState,
  now: number = SEED_BASE_TIME
): { state: LibraryState; changed: boolean; promotedForCurrentUser: NotificationItem[] } {
  let changed = false;
  const addedNotifications: NotificationItem[] = [];
  const promotedForCurrentUser: NotificationItem[] = [];
  const existingMetaKeys = new Set(
    state.notifications.map((n) => n.metaKey).filter(Boolean) as string[]
  );

  const nextLoans: Loan[] = state.loans.map((loan) => {
    if (loan.status === "active" && now >= loan.expiresAt) {
      changed = true;
      const book = getBookFromList(state.books, loan.bookId);
      const bookTitle = book?.title || loan.bookId;
      const borrowerName =
        state.users.find((u) => u.id === loan.userId)?.name || "Pembaca";
      addedNotifications.push({
        id: makeId("notif-exp"),
        userId: loan.userId,
        type: "loan_expired",
        bookId: loan.bookId,
        bookTitle,
        message:
          "Masa pinjam 7 hari (1 minggu) telah berakhir. Akses PDF & Audiobook ditutup otomatis dan buku dikembalikan ke rak.",
        createdAt: now,
        read: false,
        linkUrl: `/buku/${loan.bookId}`,
        severity: "warning",
      });
      addedNotifications.push({
        id: makeId("notif-adm-exp"),
        userId: ADMIN_USER_ID,
        type: "admin_loan_overdue",
        bookId: loan.bookId,
        bookTitle: `Batas Pinjam Berakhir • ${bookTitle}`,
        message: `Masa pinjam ${borrowerName} (Copy #${loan.copyNumber}) telah habis dan eksemplar dilepas otomatis.`,
        createdAt: now,
        read: false,
        linkUrl: "/admin?tab=ringkasan",
        severity: "info",
      });
      return { ...loan, status: "expired" as const };
    }
    return loan;
  });

  // Return reminder notifications for loans within 24 hours of expiry
  for (const loan of nextLoans) {
    if (loan.status !== "active") continue;
    const remaining = loan.expiresAt - now;
    if (remaining > 0 && remaining <= RETURN_REMINDER_WINDOW_MS) {
      const userKey = `reminder:${loan.id}`;
      const book = getBookFromList(state.books, loan.bookId);
      const bookTitle = book?.title || loan.bookId;
      if (!existingMetaKeys.has(userKey)) {
        existingMetaKeys.add(userKey);
        changed = true;
        addedNotifications.push({
          id: makeId("notif-rem"),
          userId: loan.userId,
          type: "return_reminder",
          bookId: loan.bookId,
          bookTitle,
          message: `Pengingat pengembalian: sisa waktu pinjam ${formatRemainingTime(
            loan.expiresAt,
            now
          )} (Copy #${loan.copyNumber}).`,
          createdAt: now,
          read: false,
          linkUrl: "/rak-saya",
          severity: "warning",
          metaKey: userKey,
        });
      }
    }
  }

  const removedQueueIds = new Set<string>();

  for (const book of state.books) {
    const bookQueue = state.queues
      .filter((q) => q.bookId === book.id)
      .sort((a, b) => a.joinedAt - b.joinedAt);

    if (bookQueue.length === 0) continue;

    const activeForBook = nextLoans.filter(
      (l) => l.bookId === book.id && l.status === "active"
    );

    let queueIdx = 0;
    while (activeForBook.length < book.totalCopies && queueIdx < bookQueue.length) {
      const entry = bookQueue[queueIdx];
      queueIdx++;
      removedQueueIds.add(entry.id);
      changed = true;

      const alreadyActive = activeForBook.some((l) => l.userId === entry.userId);
      if (alreadyActive) continue;

      const copyNumber = findLowestAvailableCopy(book, activeForBook);
      if (copyNumber === null) break;

      const newLoan: Loan = {
        id: makeId("loan-acc"),
        bookId: book.id,
        userId: entry.userId,
        copyNumber,
        borrowedAt: now,
        expiresAt: now + LOAN_DURATION_MS,
        status: "active",
        fromQueue: true,
      };
      nextLoans.push(newLoan);
      activeForBook.push(newLoan);

      const notif: NotificationItem = {
        id: makeId("notif-acc"),
        userId: entry.userId,
        type: "queue_acc",
        bookId: book.id,
        bookTitle: book.title,
        message: `Antrean Di-ACC! Eksemplar #${copyNumber} siap dibaca${
          book.hasAudiobook ? " & didengarkan" : ""
        } selama 7 hari.`,
        createdAt: now,
        read: false,
        linkUrl: `/baca/${book.id}`,
        severity: "info",
      };
      addedNotifications.push(notif);

      const borrowerName =
        state.users.find((u) => u.id === entry.userId)?.name || "Pembaca";
      addedNotifications.push({
        id: makeId("notif-adm-acc"),
        userId: ADMIN_USER_ID,
        type: "admin_loan_activity",
        bookId: book.id,
        bookTitle: `Antrean Promosi Otomatis • ${book.title}`,
        message: `${borrowerName} otomatis mendapat Copy #${copyNumber} dari daftar antrean.`,
        createdAt: now,
        read: false,
        linkUrl: "/admin?tab=ringkasan",
        severity: "info",
      });

      if (state.currentUserId && entry.userId === state.currentUserId) {
        promotedForCurrentUser.push(notif);
      }
    }
  }

  if (!changed) {
    return { state, changed: false, promotedForCurrentUser: [] };
  }

  const nextQueues = state.queues.filter((q) => !removedQueueIds.has(q.id));
  const nextNotifications = [...addedNotifications, ...state.notifications].slice(0, 120);

  return {
    changed: true,
    promotedForCurrentUser,
    state: {
      ...state,
      loans: nextLoans,
      queues: nextQueues,
      notifications: nextNotifications,
    },
  };
}

export function computeBookAvailability(
  book: Book,
  loans: Loan[],
  queues: LibraryState["queues"],
  now: number = SEED_BASE_TIME
): BookAvailability {
  const activeLoans = loans
    .filter((l) => l.bookId === book.id && l.status === "active" && l.expiresAt > now)
    .sort((a, b) => a.copyNumber - b.copyNumber);

  const queueEntries = queues
    .filter((q) => q.bookId === book.id)
    .sort((a, b) => a.joinedAt - b.joinedAt);

  const availableCopies = Math.max(0, book.totalCopies - activeLoans.length);
  const soonestReturnAt =
    activeLoans.length > 0
      ? Math.min(...activeLoans.map((l) => l.expiresAt))
      : null;

  return {
    totalCopies: book.totalCopies,
    activeCount: activeLoans.length,
    availableCopies,
    queueCount: queueEntries.length,
    activeLoans,
    queueEntries,
    soonestReturnAt,
  };
}

export function computeBookRatingStats(
  bookId: string,
  reviews: Review[]
): BookRatingStats {
  const bookReviews = reviews.filter((r) => r.bookId === bookId);
  const distribution: Record<RatingValue, number> = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  if (bookReviews.length === 0) {
    return { average: 0, count: 0, distribution };
  }

  let sum = 0;
  for (const r of bookReviews) {
    sum += r.rating;
    distribution[r.rating] = (distribution[r.rating] || 0) + 1;
  }

  return {
    average: Number((sum / bookReviews.length).toFixed(1)),
    count: bookReviews.length,
    distribution,
  };
}

export function computeUserBookStatus(
  bookId: string,
  userId: string | null,
  loans: Loan[],
  queues: LibraryState["queues"],
  now: number = SEED_BASE_TIME
): UserBookStatus {
  if (!userId) return { kind: "none" };

  const activeLoan = loans.find(
    (l) =>
      l.bookId === bookId &&
      l.userId === userId &&
      l.status === "active" &&
      l.expiresAt > now
  );
  if (activeLoan) {
    return { kind: "active_loan", activeLoan };
  }

  const bookQueue = queues
    .filter((q) => q.bookId === bookId)
    .sort((a, b) => a.joinedAt - b.joinedAt);
  const qIndex = bookQueue.findIndex((q) => q.userId === userId);
  if (qIndex !== -1) {
    return {
      kind: "queued",
      queuePosition: qIndex + 1,
      queueEntry: bookQueue[qIndex],
    };
  }

  const expiredLoans = loans
    .filter((l) => l.bookId === bookId && l.userId === userId && l.status === "expired")
    .sort((a, b) => b.expiresAt - a.expiresAt);
  if (expiredLoans.length > 0) {
    return { kind: "expired_loan", latestExpiredLoan: expiredLoans[0] };
  }

  return { kind: "none" };
}

export function searchBooksGeneral(books: Book[], query: string): Book[] {
  const q = query.trim().toLowerCase();
  if (!q) return books;
  const terms = q.split(/\s+/).filter(Boolean);

  return books.filter((book) => {
    const haystack = [
      book.title,
      book.subtitle,
      book.author,
      book.publisher,
      book.eisbn,
      book.eisbn.replace(/-/g, ""),
      book.category,
      String(book.year),
      book.synopsis,
      book.hasAudiobook ? "audiobook audio" : "",
      book.audiobook?.narrator || "",
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}

export function searchGalleryItems(
  items: GalleryItem[],
  query: string
): GalleryItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const terms = q.split(/\s+/).filter(Boolean);

  return items.filter((item) => {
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

    return terms.every((term) => haystack.includes(term));
  });
}
