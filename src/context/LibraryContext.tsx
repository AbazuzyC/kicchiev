"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BOOKS_CATALOG,
  SEED_BASE_TIME,
  STATE_VERSION,
  STORAGE_KEY,
  createInitialLibraryState,
} from "@/data/seed";
import { LOAN_DURATION_MS, RATING_META, getInitials } from "@/lib/format";
import {
  computeBookAvailability,
  computeBookRatingStats,
  computeUserBookStatus,
  findLowestAvailableCopy,
  getBookById,
  makeId,
  reconcileState,
} from "@/lib/library-engine";
import type {
  BookAvailability,
  BookRatingStats,
  LibraryState,
  NotificationItem,
  RatingValue,
  Review,
  ToastMessage,
  UserAccount,
  UserBookStatus,
} from "@/types/library";

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface ActionResult {
  ok: boolean;
  message: string;
}

interface SubmitReviewPayload {
  bookId: string;
  rating: RatingValue;
  title: string;
  comment: string;
}

interface LibraryContextValue {
  hydrated: boolean;
  state: LibraryState;
  currentUser: UserAccount | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;

  // Auth (user-only, no admin)
  login: (identifier: string, password: string) => AuthResult;
  register: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
  }) => AuthResult;
  logout: () => void;
  switchDemoAccount: (userId: string) => void;

  // Borrowing & Queue
  borrowBook: (bookId: string) => ActionResult;
  joinQueue: (bookId: string) => ActionResult;
  cancelQueue: (bookId: string) => ActionResult;
  returnBook: (loanId: string) => ActionResult;

  // Reviews
  submitReview: (payload: SubmitReviewPayload) => ActionResult;
  deleteReview: (reviewId: string) => void;
  toggleHelpful: (reviewId: string) => void;

  // Notifications
  unreadNotificationsCount: number;
  userNotifications: NotificationItem[];
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;

  // Simulation helpers for presentation & testing
  simulateExpireLoan: (loanId: string) => ActionResult;
  simulateFreeCopyForQueue: (bookId: string) => ActionResult;
  resetDemoData: () => void;
  runReconcileNow: () => void;

  // Selectors
  getBookAvailability: (bookId: string) => BookAvailability;
  getBookRatingStats: (bookId: string) => BookRatingStats;
  getUserBookStatus: (bookId: string) => UserBookStatus;
  getBookReviews: (bookId: string) => Review[];
  getUserName: (userId: string) => string;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

const INITIAL_SSR_STATE = createInitialLibraryState();

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LibraryState>(INITIAL_SSR_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [clockNow, setClockNow] = useState(SEED_BASE_TIME);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimers = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = makeId("toast");
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
      toastTimers.current.set(id, timer);
    },
    [dismissToast]
  );

  const persistState = useCallback((next: LibraryState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, []);

  const commitState = useCallback(
    (updater: (prev: LibraryState) => LibraryState) => {
      const now = Date.now();
      setClockNow(now);
      let promotedToasts: NotificationItem[] = [];
      setState((prev) => {
        const preReconciled = reconcileState(prev, now).state;
        const rawNext = updater(preReconciled);
        const reconciled = reconcileState(rawNext, now);
        promotedToasts = reconciled.promotedForCurrentUser;
        persistState(reconciled.state);
        return reconciled.state;
      });
      for (const notif of promotedToasts) {
        pushToast({
          title: `Antrean Di-ACC: ${notif.bookTitle}`,
          description: notif.message,
          tone: "mint",
        });
      }
    },
    [persistState, pushToast]
  );

  // Hydrate from localStorage on mount with real current time seed fallback
  useEffect(() => {
    const timer = window.setTimeout(() => {
      let loaded: LibraryState | null = null;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as LibraryState;
          if (parsed && parsed.version === STATE_VERSION && Array.isArray(parsed.users)) {
            loaded = parsed;
          }
        }
      } catch {
        loaded = null;
      }

      const now = Date.now();
      setClockNow(now);
      const base = loaded ?? createInitialLibraryState(now);
      const { state: reconciled, promotedForCurrentUser } = reconcileState(base, now);
      setState(reconciled);
      persistState(reconciled);
      setHydrated(true);

      for (const notif of promotedForCurrentUser) {
        pushToast({
          title: `Antrean Di-ACC: ${notif.bookTitle}`,
          description: notif.message,
          tone: "mint",
        });
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [persistState, pushToast]);

  // Cross-tab localStorage sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as LibraryState;
          if (parsed && parsed.version === STATE_VERSION) {
            setState(reconcileState(parsed, Date.now()).state);
          }
        } catch {
          // Ignore malformed external updates
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Periodic background reconciliation (every 20s) for 7-day auto-expiry & FIFO ACC
  useEffect(() => {
    if (!hydrated) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setClockNow(now);
      let promoted: NotificationItem[] = [];
      setState((prev) => {
        const res = reconcileState(prev, now);
        if (!res.changed) return prev;
        promoted = res.promotedForCurrentUser;
        persistState(res.state);
        return res.state;
      });
      for (const notif of promoted) {
        pushToast({
          title: `Antrean Di-ACC: ${notif.bookTitle}`,
          description: notif.message,
          tone: "mint",
        });
      }
    }, 20000);
    return () => window.clearInterval(interval);
  }, [hydrated, persistState, pushToast]);

  const runReconcileNow = useCallback(() => {
    commitState((prev) => prev);
  }, [commitState]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  // --- AUTH ---
  const login = useCallback(
    (identifier: string, password: string): AuthResult => {
      const cleanId = identifier.trim().toLowerCase();
      const user = state.users.find(
        (u) =>
          u.email.toLowerCase() === cleanId || u.username.toLowerCase() === cleanId
      );
      if (!user) {
        return { ok: false, error: "Akun tidak ditemukan. Periksa email atau username Anda." };
      }
      if (user.password !== password) {
        return { ok: false, error: "Kata sandi salah. Silakan coba lagi." };
      }

      commitState((prev) => ({
        ...prev,
        currentUserId: user.id,
      }));
      pushToast({
        title: `Selamat datang kembali, ${user.name}`,
        description: "Anda siap meminjam koleksi dan membaca PDF.",
        tone: "mint",
      });
      return { ok: true };
    },
    [state.users, commitState, pushToast]
  );

  const register = useCallback(
    (payload: {
      name: string;
      username: string;
      email: string;
      password: string;
    }): AuthResult => {
      const name = payload.name.trim();
      const username = payload.username.trim().toLowerCase().replace(/\s+/g, "");
      const email = payload.email.trim().toLowerCase();
      const password = payload.password;

      if (name.length < 2) {
        return { ok: false, error: "Nama lengkap minimal 2 karakter." };
      }
      if (username.length < 3) {
        return { ok: false, error: "Username minimal 3 karakter." };
      }
      if (!email.includes("@")) {
        return { ok: false, error: "Masukkan alamat email yang valid." };
      }
      if (password.length < 6) {
        return { ok: false, error: "Kata sandi minimal 6 karakter." };
      }

      const duplicate = state.users.find(
        (u) => u.email.toLowerCase() === email || u.username.toLowerCase() === username
      );
      if (duplicate) {
        return { ok: false, error: "Email atau username sudah terdaftar." };
      }

      const newUser: UserAccount = {
        id: makeId("user"),
        name,
        username,
        email,
        password,
        avatarInitials: getInitials(name),
        joinedAt: Date.now(),
      };

      commitState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUser.id,
      }));

      pushToast({
        title: `Akun berhasil dibuat!`,
        description: `Halo ${name}, selamat menjelajahi katalog Pustaka Kicchiev.`,
        tone: "mint",
      });
      return { ok: true };
    },
    [state.users, commitState, pushToast]
  );

  const logout = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      currentUserId: null,
    }));
    pushToast({
      title: "Anda telah keluar",
      description: "Sampai jumpa di sesi baca berikutnya.",
      tone: "cocoa",
    });
  }, [commitState, pushToast]);

  const switchDemoAccount = useCallback(
    (userId: string) => {
      const target = state.users.find((u) => u.id === userId);
      if (!target) return;
      commitState((prev) => ({
        ...prev,
        currentUserId: target.id,
      }));
      pushToast({
        title: `Masuk sebagai ${target.name}`,
        description: `Akun demo aktif (${target.email}).`,
        tone: "mint",
      });
    },
    [state.users, commitState, pushToast]
  );

  // --- BORROWING & QUEUE ---
  const borrowBook = useCallback(
    (bookId: string): ActionResult => {
      if (!state.currentUserId) {
        return { ok: false, message: "Silakan masuk terlebih dahulu untuk meminjam buku." };
      }
      const book = getBookById(bookId);
      if (!book) {
        return { ok: false, message: "Buku tidak ditemukan." };
      }

      const now = Date.now();
      const fresh = reconcileState(state, now).state;
      const userId = fresh.currentUserId!;

      const alreadyBorrowed = fresh.loans.some(
        (l) =>
          l.bookId === bookId &&
          l.userId === userId &&
          l.status === "active" &&
          l.expiresAt > now
      );
      if (alreadyBorrowed) {
        return { ok: false, message: "Anda sudah memiliki akses aktif untuk buku ini." };
      }

      const availability = computeBookAvailability(book, fresh.loans, fresh.queues, now);
      if (availability.availableCopies <= 0) {
        return {
          ok: false,
          message: "Semua eksemplar sedang dipinjam. Silakan masuk daftar antrean.",
        };
      }

      const copyNumber = findLowestAvailableCopy(book, availability.activeLoans);
      if (copyNumber === null) {
        return { ok: false, message: "Eksemplar sedang penuh." };
      }

      const newLoan = {
        id: makeId("loan"),
        bookId,
        userId,
        copyNumber,
        borrowedAt: now,
        expiresAt: now + LOAN_DURATION_MS,
        status: "active" as const,
        fromQueue: false,
      };

      const notif: NotificationItem = {
        id: makeId("notif"),
        userId,
        type: "loan_started",
        bookId,
        bookTitle: book.title,
        message: `Peminjaman Eksemplar #${copyNumber} berhasil di-ACC! Akses PDF Reader aktif selama 7 hari.`,
        createdAt: now,
        read: false,
      };

      commitState((prev) => ({
        ...prev,
        loans: [newLoan, ...prev.loans],
        queues: prev.queues.filter((q) => !(q.bookId === bookId && q.userId === userId)),
        notifications: [notif, ...prev.notifications].slice(0, 80),
      }));

      pushToast({
        title: `Berhasil meminjam "${book.title}"`,
        description: `Eksemplar #${copyNumber} aktif 7 hari. Siap dibaca di PDF Reader!`,
        tone: "mint",
      });
      return { ok: true, message: "Peminjaman berhasil! Selamat membaca." };
    },
    [state, commitState, pushToast]
  );

  const joinQueue = useCallback(
    (bookId: string): ActionResult => {
      if (!state.currentUserId) {
        return { ok: false, message: "Silakan masuk terlebih dahulu untuk masuk antrean." };
      }
      const book = getBookById(bookId);
      if (!book) return { ok: false, message: "Buku tidak ditemukan." };

      const now = Date.now();
      const fresh = reconcileState(state, now).state;
      const userId = fresh.currentUserId!;

      const avail = computeBookAvailability(book, fresh.loans, fresh.queues, now);
      if (avail.availableCopies > 0) {
        return borrowBook(bookId);
      }

      const alreadyQueued = fresh.queues.some(
        (q) => q.bookId === bookId && q.userId === userId
      );
      if (alreadyQueued) {
        return { ok: false, message: "Anda sudah berada dalam daftar antrean buku ini." };
      }

      const position = avail.queueCount + 1;
      const entry = {
        id: makeId("queue"),
        bookId,
        userId,
        joinedAt: now,
      };

      const notif: NotificationItem = {
        id: makeId("notif-q"),
        userId,
        type: "info",
        bookId,
        bookTitle: book.title,
        message: `Anda masuk antrean posisi #${position}. Akses PDF otomatis aktif saat ada eksemplar yang kembali.`,
        createdAt: now,
        read: false,
      };

      commitState((prev) => ({
        ...prev,
        queues: [...prev.queues, entry],
        notifications: [notif, ...prev.notifications].slice(0, 80),
      }));

      pushToast({
        title: `Masuk Antrean #${position}`,
        description: `${book.title} akan otomatis terbuka saat giliran Anda di-ACC.`,
        tone: "mint",
      });
      return { ok: true, message: `Anda terdaftar di posisi antrean #${position}.` };
    },
    [state, borrowBook, commitState, pushToast]
  );

  const cancelQueue = useCallback(
    (bookId: string): ActionResult => {
      if (!state.currentUserId) {
        return { ok: false, message: "Anda belum masuk." };
      }
      const book = getBookById(bookId);
      const userId = state.currentUserId;
      commitState((prev) => ({
        ...prev,
        queues: prev.queues.filter((q) => !(q.bookId === bookId && q.userId === userId)),
      }));
      pushToast({
        title: "Antrean dibatalkan",
        description: book ? `Keluar dari antrean "${book.title}".` : undefined,
        tone: "cocoa",
      });
      return { ok: true, message: "Antrean berhasil dibatalkan." };
    },
    [state.currentUserId, commitState, pushToast]
  );

  const returnBook = useCallback(
    (loanId: string): ActionResult => {
      const target = state.loans.find((l) => l.id === loanId);
      if (!target) return { ok: false, message: "Data peminjaman tidak ditemukan." };
      const book = getBookById(target.bookId);
      const now = Date.now();

      commitState((prev) => ({
        ...prev,
        loans: prev.loans.map((l) =>
          l.id === loanId
            ? { ...l, status: "returned" as const, returnedAt: now }
            : l
        ),
      }));

      pushToast({
        title: "Buku dikembalikan",
        description: book
          ? `"${book.title}" dikembalikan ke rak dan antrean berikutnya diproses.`
          : undefined,
        tone: "cocoa",
      });
      return { ok: true, message: "Buku berhasil dikembalikan." };
    },
    [state.loans, commitState, pushToast]
  );

  // --- REVIEWS ---
  const submitReview = useCallback(
    (payload: SubmitReviewPayload): ActionResult => {
      if (!state.currentUserId) {
        return { ok: false, message: "Masuk terlebih dahulu untuk memberi rating dan ulasan." };
      }
      const user = state.users.find((u) => u.id === state.currentUserId);
      if (!user) return { ok: false, message: "Akun tidak ditemukan." };

      const comment = payload.comment.trim();
      const title = payload.title.trim() || RATING_META[payload.rating].defaultHeadline;
      if (comment.length < 8) {
        return { ok: false, message: "Tuliskan komentar minimal 8 karakter agar membantu pembaca lain." };
      }

      const hasBorrowed = state.loans.some(
        (l) => l.bookId === payload.bookId && l.userId === user.id
      );

      commitState((prev) => {
        const existingIndex = prev.reviews.findIndex(
          (r) => r.bookId === payload.bookId && r.userId === user.id
        );
        if (existingIndex !== -1) {
          const updated = [...prev.reviews];
          updated[existingIndex] = {
            ...updated[existingIndex],
            rating: payload.rating,
            ratingLabel: RATING_META[payload.rating].label,
            title,
            comment,
            createdAt: Date.now(),
            verifiedBorrower: hasBorrowed || updated[existingIndex].verifiedBorrower,
          };
          return { ...prev, reviews: updated };
        }

        const newReview: Review = {
          id: makeId("rev"),
          bookId: payload.bookId,
          userId: user.id,
          userName: user.name,
          rating: payload.rating,
          ratingLabel: RATING_META[payload.rating].label,
          title,
          comment,
          createdAt: Date.now(),
          verifiedBorrower: hasBorrowed,
          helpfulUserIds: [],
        };
        return { ...prev, reviews: [newReview, ...prev.reviews] };
      });

      pushToast({
        title: `Ulasan ${payload.rating} bintang tersimpan`,
        description: `Kategori penilaian: ${RATING_META[payload.rating].label}`,
        tone: "mint",
      });
      return { ok: true, message: "Ulasan Anda telah dipublikasikan." };
    },
    [state.currentUserId, state.users, state.loans, commitState, pushToast]
  );

  const deleteReview = useCallback(
    (reviewId: string) => {
      if (!state.currentUserId) return;
      commitState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter(
          (r) => !(r.id === reviewId && r.userId === prev.currentUserId)
        ),
      }));
      pushToast({ title: "Ulasan dihapus", tone: "cocoa" });
    },
    [state.currentUserId, commitState, pushToast]
  );

  const toggleHelpful = useCallback(
    (reviewId: string) => {
      if (!state.currentUserId) {
        pushToast({
          title: "Masuk untuk menandai ulasan membantu",
          tone: "cocoa",
        });
        return;
      }
      const userId = state.currentUserId;
      commitState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => {
          if (r.id !== reviewId) return r;
          const exists = r.helpfulUserIds.includes(userId);
          return {
            ...r,
            helpfulUserIds: exists
              ? r.helpfulUserIds.filter((id) => id !== userId)
              : [...r.helpfulUserIds, userId],
          };
        }),
      }));
    },
    [state.currentUserId, commitState, pushToast]
  );

  // --- NOTIFICATIONS ---
  const userNotifications = useMemo(() => {
    if (!state.currentUserId) return [];
    return state.notifications
      .filter((n) => n.userId === state.currentUserId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [state.notifications, state.currentUserId]);

  const unreadNotificationsCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      commitState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
    },
    [commitState]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!state.currentUserId) return;
    commitState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === prev.currentUserId ? { ...n, read: true } : n
      ),
    }));
  }, [state.currentUserId, commitState]);

  // --- SIMULATION HELPERS ---
  const simulateExpireLoan = useCallback(
    (loanId: string): ActionResult => {
      const target = state.loans.find((l) => l.id === loanId);
      if (!target) return { ok: false, message: "Peminjaman tidak ditemukan." };
      const book = getBookById(target.bookId);

      commitState((prev) => ({
        ...prev,
        loans: prev.loans.map((l) =>
          l.id === loanId ? { ...l, expiresAt: Date.now() - 1000 } : l
        ),
      }));

      pushToast({
        title: "Simulasi 7 Hari Berlalu",
        description: book
          ? `Masa pinjam "${book.title}" berakhir. Akses PDF dicabut otomatis.`
          : "Masa pinjam berakhir dan akses PDF dicabut.",
        tone: "alert",
      });
      return { ok: true, message: "Simulasi masa pinjam 7 hari berakhir berhasil dijalankan." };
    },
    [state.loans, commitState, pushToast]
  );

  const simulateFreeCopyForQueue = useCallback(
    (bookId: string): ActionResult => {
      const book = getBookById(bookId);
      if (!book) return { ok: false, message: "Buku tidak ditemukan." };

      const activeForBook = state.loans
        .filter((l) => l.bookId === bookId && l.status === "active")
        .sort((a, b) => a.borrowedAt - b.borrowedAt);

      if (activeForBook.length === 0) {
        return { ok: false, message: "Sudah ada eksemplar yang tersedia." };
      }

      const earliest = activeForBook[0];
      commitState((prev) => ({
        ...prev,
        loans: prev.loans.map((l) =>
          l.id === earliest.id
            ? { ...l, status: "returned" as const, returnedAt: Date.now() }
            : l
        ),
      }));

      pushToast({
        title: "Simulasi Copy Tersedia",
        description: `1 eksemplar "${book.title}" dikembalikan; antrean terdepan otomatis di-ACC!`,
        tone: "mint",
      });
      return { ok: true, message: "Eksemplar dikembalikan dan antrean diproses." };
    },
    [state.loans, commitState, pushToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialLibraryState(Date.now());
    const { state: reconciled } = reconcileState(fresh, Date.now());
    setState(reconciled);
    persistState(reconciled);
    pushToast({
      title: "Data demo dipulihkan",
      description: `Semua ${BOOKS_CATALOG.length} koleksi, antrean, dan ulasan kembali ke kondisi awal.`,
      tone: "mint",
    });
  }, [persistState, pushToast]);

  // --- SELECTORS ---
  const getBookAvailability = useCallback(
    (bookId: string): BookAvailability => {
      const book = getBookById(bookId);
      if (!book) {
        return {
          totalCopies: 0,
          activeCount: 0,
          availableCopies: 0,
          queueCount: 0,
          activeLoans: [],
          queueEntries: [],
          soonestReturnAt: null,
        };
      }
      return computeBookAvailability(
        book,
        state.loans,
        state.queues,
        hydrated ? clockNow : SEED_BASE_TIME
      );
    },
    [state.loans, state.queues, hydrated, clockNow]
  );

  const getBookRatingStats = useCallback(
    (bookId: string): BookRatingStats => computeBookRatingStats(bookId, state.reviews),
    [state.reviews]
  );

  const getUserBookStatus = useCallback(
    (bookId: string): UserBookStatus =>
      computeUserBookStatus(
        bookId,
        state.currentUserId,
        state.loans,
        state.queues,
        hydrated ? clockNow : SEED_BASE_TIME
      ),
    [state.currentUserId, state.loans, state.queues, hydrated, clockNow]
  );

  const getBookReviews = useCallback(
    (bookId: string): Review[] =>
      state.reviews
        .filter((r) => r.bookId === bookId)
        .sort((a, b) => b.createdAt - a.createdAt),
    [state.reviews]
  );

  const getUserName = useCallback(
    (userId: string): string =>
      state.users.find((u) => u.id === userId)?.name || "Anggota Pustaka",
    [state.users]
  );

  const value: LibraryContextValue = {
    hydrated,
    state,
    currentUser,
    toasts,
    dismissToast,
    pushToast,
    login,
    register,
    logout,
    switchDemoAccount,
    borrowBook,
    joinQueue,
    cancelQueue,
    returnBook,
    submitReview,
    deleteReview,
    toggleHelpful,
    unreadNotificationsCount,
    userNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    simulateExpireLoan,
    simulateFreeCopyForQueue,
    resetDemoData,
    runReconcileNow,
    getBookAvailability,
    getBookRatingStats,
    getUserBookStatus,
    getBookReviews,
    getUserName,
  };

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error("useLibrary must be used within LibraryProvider");
  }
  return ctx;
}
