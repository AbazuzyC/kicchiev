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
  LEGACY_STORAGE_KEY_V2,
  SEED_BASE_TIME,
  STATE_VERSION,
  STORAGE_KEY,
  createInitialLibraryState,
} from "@/data/seed";
import {
  createSeedAdminNotifications,
  createSeedGalleryItems,
  createSeedLibrarianTickets,
} from "@/data/gallery-seed";
import { deleteMediaBlob } from "@/lib/media-store";
import { LOAN_DURATION_MS, RATING_META, getInitials } from "@/lib/format";
import {
  ADMIN_USER_ID,
  computeBookAvailability,
  computeBookRatingStats,
  computeUserBookStatus,
  findLowestAvailableCopy,
  getBookFromList,
  makeId,
  reconcileState,
  slugifyTitle,
} from "@/lib/library-engine";
import type {
  Book,
  BookAvailability,
  BookRatingStats,
  GalleryItem,
  LibrarianTicket,
  LibraryState,
  NewBookInput,
  NewGalleryInput,
  NewLibrarianTicketInput,
  NotificationItem,
  RatingValue,
  Review,
  ToastMessage,
  UserAccount,
  UserBookStatus,
  UserRole,
} from "@/types/library";

interface AuthResult {
  ok: boolean;
  error?: string;
  role?: UserRole;
}

interface ActionResult {
  ok: boolean;
  message: string;
}

interface AddBookResult {
  ok: boolean;
  message: string;
  book?: Book;
}

interface SubmitReviewPayload {
  bookId: string;
  rating: RatingValue;
  title: string;
  comment: string;
}

interface AddGalleryResult {
  ok: boolean;
  message: string;
  item?: GalleryItem;
}

interface SubmitTicketResult {
  ok: boolean;
  message: string;
  ticket?: LibrarianTicket;
}

interface LibraryContextValue {
  hydrated: boolean;
  state: LibraryState;
  books: Book[];
  galleryItems: GalleryItem[];
  librarianTickets: LibrarianTicket[];
  categories: string[];
  galleryCategories: string[];
  currentUser: UserAccount | null;
  isAdmin: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;

  // Auth & Security
  login: (identifier: string, password: string) => AuthResult;
  register: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
  }) => AuthResult;
  logout: () => void;
  reportUnauthorizedAccess: (path: string) => void;

  // Admin Book Management
  addBook: (input: NewBookInput) => AddBookResult;
  updateBook: (bookId: string, input: NewBookInput) => AddBookResult;
  deleteBook: (bookId: string) => ActionResult;
  adminReleaseLoan: (loanId: string) => ActionResult;

  // Gallery Management
  addGalleryItem: (input: NewGalleryInput) => AddGalleryResult;
  updateGalleryItem: (itemId: string, input: NewGalleryInput) => AddGalleryResult;
  deleteGalleryItem: (itemId: string) => ActionResult;

  // Ask Librarian & Reports
  submitLibrarianTicket: (input: NewLibrarianTicketInput) => SubmitTicketResult;
  replyLibrarianTicket: (ticketId: string, replyMessage: string) => ActionResult;
  resolveLibrarianTicket: (ticketId: string) => ActionResult;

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

  // State reconciliation
  runReconcileNow: () => void;

  // Selectors
  getBookById: (bookId: string) => Book | undefined;
  getGalleryItemById: (itemId: string) => GalleryItem | undefined;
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
      setState((prev) => {
        const preReconciled = reconcileState(prev, now).state;
        const rawNext = updater(preReconciled);
        const reconciled = reconcileState(rawNext, now);
        persistState(reconciled.state);
        if (reconciled.promotedForCurrentUser.length > 0) {
          const promoted = reconciled.promotedForCurrentUser;
          window.setTimeout(() => {
            for (const notif of promoted) {
              pushToast({
                title: `Antrean Di-ACC: ${notif.bookTitle}`,
                description: notif.message,
                tone: "mint",
              });
            }
          }, 0);
        }
        return reconciled.state;
      });
    },
    [persistState, pushToast]
  );

  // Hydrate from localStorage on mount with macrotask callback
  useEffect(() => {
    const timer = window.setTimeout(() => {
      let loaded: LibraryState | null = null;
      const now = Date.now();
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as LibraryState;
          if (
            parsed &&
            parsed.version === STATE_VERSION &&
            Array.isArray(parsed.users) &&
            Array.isArray(parsed.books)
          ) {
            loaded = {
              ...parsed,
              galleryItems: Array.isArray(parsed.galleryItems)
                ? parsed.galleryItems
                : createSeedGalleryItems(now),
              librarianTickets: Array.isArray(parsed.librarianTickets)
                ? parsed.librarianTickets
                : createSeedLibrarianTickets(now),
              failedLoginAttempts: parsed.failedLoginAttempts ?? {},
            };
          }
        } else {
          const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY_V2);
          if (legacyRaw) {
            const legacy = JSON.parse(legacyRaw) as Partial<LibraryState>;
            if (legacy && Array.isArray(legacy.users) && Array.isArray(legacy.books)) {
              loaded = {
                ...createInitialLibraryState(now),
                ...legacy,
                version: STATE_VERSION,
                galleryItems: createSeedGalleryItems(now),
                librarianTickets: createSeedLibrarianTickets(now),
                notifications: [
                  ...createSeedAdminNotifications(now),
                  ...(Array.isArray(legacy.notifications) ? legacy.notifications : []),
                ].slice(0, 120),
                failedLoginAttempts: {},
              };
            }
          }
        }
      } catch {
        loaded = null;
      }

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
          // Ignore malformed updates
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Periodic background reconciliation (every 20s)
  useEffect(() => {
    if (!hydrated) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setClockNow(now);
      setState((prev) => {
        const res = reconcileState(prev, now);
        if (!res.changed) return prev;
        persistState(res.state);
        if (res.promotedForCurrentUser.length > 0) {
          const promoted = res.promotedForCurrentUser;
          window.setTimeout(() => {
            for (const notif of promoted) {
              pushToast({
                title: `Antrean Di-ACC: ${notif.bookTitle}`,
                description: notif.message,
                tone: "mint",
              });
            }
          }, 0);
        }
        return res.state;
      });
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

  const isAdmin = currentUser?.role === "admin";

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(state.books.map((b) => b.category)))],
    [state.books]
  );

  const galleryCategories = useMemo(
    () => [
      "Semua",
      ...Array.from(new Set(state.galleryItems.map((g) => g.category))),
    ],
    [state.galleryItems]
  );

  const getBookById = useCallback(
    (bookId: string): Book | undefined => getBookFromList(state.books, bookId),
    [state.books]
  );

  const getGalleryItemById = useCallback(
    (itemId: string): GalleryItem | undefined =>
      state.galleryItems.find((g) => g.id === itemId),
    [state.galleryItems]
  );

  // --- AUTH & SECURITY ---
  const login = useCallback(
    (identifier: string, password: string): AuthResult => {
      const cleanId = identifier.trim().toLowerCase();
      const now = Date.now();
      const user = state.users.find(
        (u) =>
          u.email.toLowerCase() === cleanId || u.username.toLowerCase() === cleanId
      );

      const recordFailedAttempt = (reason: string) => {
        const prevRec = state.failedLoginAttempts?.[cleanId];
        const withinWindow = prevRec && now - prevRec.lastAttemptAt < 30 * 60 * 1000;
        const nextCount = withinWindow ? prevRec.count + 1 : 1;
        const isAdminTarget = user?.role === "admin" || cleanId.includes("admin");
        const shouldAlertAdmin = nextCount >= 3 || isAdminTarget;

        commitState((prev) => {
          const addedNotif: NotificationItem[] = shouldAlertAdmin
            ? [
                {
                  id: makeId("notif-sec"),
                  userId: ADMIN_USER_ID,
                  type: "admin_security_alert",
                  bookId: "security-login",
                  bookTitle: isAdminTarget
                    ? "Peringatan Keamanan • Percobaan Login Admin"
                    : "Login Mencurigakan Terdeteksi",
                  message: `Terdeteksi ${nextCount}x percobaan masuk gagal untuk identitas "${
                    cleanId || "(kosong)"
                  }" (${reason}).`,
                  createdAt: now,
                  read: false,
                  linkUrl: "/admin?tab=notifikasi",
                  severity: "alert",
                },
              ]
            : [];
          return {
            ...prev,
            failedLoginAttempts: {
              ...(prev.failedLoginAttempts || {}),
              [cleanId || "unknown"]: { count: nextCount, lastAttemptAt: now },
            },
            notifications: [...addedNotif, ...prev.notifications].slice(0, 120),
          };
        });
      };

      if (!user) {
        recordFailedAttempt("akun tidak terdaftar");
        return {
          ok: false,
          error: "Akun tidak ditemukan. Periksa email atau username Anda.",
        };
      }
      if (user.password !== password) {
        recordFailedAttempt("kata sandi salah");
        return { ok: false, error: "Kata sandi salah. Silakan coba lagi." };
      }

      const prevFailures = state.failedLoginAttempts?.[cleanId]?.count ?? 0;

      commitState((prev) => {
        const nextAttempts = { ...(prev.failedLoginAttempts || {}) };
        delete nextAttempts[cleanId];
        const secNotifs: NotificationItem[] =
          prevFailures >= 2
            ? [
                {
                  id: makeId("notif-sec-ok"),
                  userId: ADMIN_USER_ID,
                  type: "admin_security_alert",
                  bookId: "security-login-recover",
                  bookTitle: `Aktivitas Login • ${user.name}`,
                  message: `Akun ${user.username} berhasil masuk setelah ${prevFailures}x gagal login sebelumnya. Harap pantau bila mencurigakan.`,
                  createdAt: now,
                  read: false,
                  linkUrl: "/admin?tab=notifikasi",
                  severity: "warning",
                },
              ]
            : [];
        return {
          ...prev,
          currentUserId: user.id,
          failedLoginAttempts: nextAttempts,
          notifications: [...secNotifs, ...prev.notifications].slice(0, 120),
        };
      });
      pushToast({
        title: `Selamat datang, ${user.name}`,
        description:
          user.role === "admin"
            ? "Akses Dashboard Admin Kicchiev aktif."
            : "Anda siap meminjam koleksi, membaca PDF, dan menjelajahi Galeri & Peta 3D.",
        tone: "mint",
      });
      return { ok: true, role: user.role };
    },
    [state.users, state.failedLoginAttempts, commitState, pushToast]
  );

  const reportUnauthorizedAccess = useCallback(
    (path: string) => {
      const now = Date.now();
      const actor = currentUser ? `${currentUser.name} (@${currentUser.username})` : "Pengunjung Anonim";
      commitState((prev) => {
        const metaKey = `unauth:${currentUser?.id || "anon"}:${path}`;
        const alreadyRecent = prev.notifications.some(
          (n) => n.metaKey === metaKey && now - n.createdAt < 5 * 60 * 1000
        );
        if (alreadyRecent) return prev;
        const notif: NotificationItem = {
          id: makeId("notif-unauth"),
          userId: ADMIN_USER_ID,
          type: "admin_security_alert",
          bookId: "security-access",
          bookTitle: "Peringatan Akses Ilegal ke Panel Admin",
          message: `${actor} mencoba membuka halaman terproteksi (${path}) tanpa otorisasi Admin.`,
          createdAt: now,
          read: false,
          linkUrl: "/admin?tab=notifikasi",
          severity: "alert",
          metaKey,
        };
        return {
          ...prev,
          notifications: [notif, ...prev.notifications].slice(0, 120),
        };
      });
    },
    [currentUser, commitState]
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
        role: "user",
        avatarInitials: getInitials(name),
        joinedAt: Date.now(),
      };

      commitState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUser.id,
      }));

      pushToast({
        title: "Akun berhasil dibuat!",
        description: `Halo ${name}, selamat menjelajahi Kicchiev.`,
        tone: "mint",
      });
      return { ok: true, role: "user" };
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
      tone: "choco",
    });
  }, [commitState, pushToast]);

  // --- ADMIN BOOK MANAGEMENT ---
  const addBook = useCallback(
    (input: NewBookInput): AddBookResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat menambah buku." };
      }
      const title = input.title.trim();
      const author = input.author.trim();
      const publisher = input.publisher.trim();
      const eisbn = input.eisbn.trim();
      const category = input.category.trim();
      const synopsis = input.synopsis.trim();

      if (!title || !author || !publisher || !eisbn || !category || !synopsis) {
        return { ok: false, message: "Lengkapi seluruh detail wajib buku." };
      }

      const duplicateEisbn = state.books.some(
        (b) => b.eisbn.replace(/-/g, "") === eisbn.replace(/-/g, "")
      );
      if (duplicateEisbn) {
        return { ok: false, message: "Nomor EISBN sudah terdaftar di katalog." };
      }

      let id = slugifyTitle(title);
      if (state.books.some((b) => b.id === id)) {
        id = `${id}-${Date.now().toString(36).slice(-4)}`;
      }

      const subtitle =
        input.subtitle.trim() || `Karya ${author} • Terbitan ${publisher}`;
      const chapters = [
        {
          title: "Bab 1: Pengantar & Latar Gagasan",
          paragraphs: [
            synopsis,
            `Dalam buku "${title}", ${author} menguraikan fondasi penting mengenai topik ${category.toLowerCase()} dengan bahasa yang jernih dan terstruktur.`,
          ],
        },
        {
          title: "Bab 2: Pembahasan Inti",
          paragraphs: [
            `Pembahasan pada bagian ini menelusuri studi kasus dan gagasan utama yang diterbitkan oleh ${publisher} pada tahun ${input.year}.`,
          ],
        },
        {
          title: "Bab 3: Refleksi & Penutup",
          paragraphs: [
            `Rangkuman poin penting serta langkah praktis bagi pembaca Kicchiev untuk mendalami "${title}" lebih jauh.`,
          ],
        },
      ];

      const customScript = input.audioScript?.trim();
      const coverImage = input.coverImage?.trim() || undefined;
      const audioSrc = input.audioSrc?.trim() || undefined;
      const audioFileName = input.audioFileName?.trim() || undefined;
      const audioDurationSec = input.audioDurationSec || undefined;

      const newBook: Book = {
        id,
        title,
        subtitle,
        author,
        publisher,
        year: Number(input.year) || new Date().getFullYear(),
        eisbn,
        category,
        pages: Math.max(24, Number(input.pages) || 180),
        language: input.language.trim() || "Indonesia",
        totalCopies: Math.max(1, Math.min(20, Number(input.totalCopies) || 1)),
        synopsis,
        pdfUrl: "generated",
        featured: true,
        hasAudiobook: Boolean(input.hasAudiobook),
        audiobook: input.hasAudiobook
          ? {
              narrator: input.narrator?.trim() || author,
              durationLabel: input.durationLabel?.trim() || "3 j 30 m",
              audioSrc,
              audioFileName,
              audioDurationSec,
              tracks: chapters.map((ch, idx) => ({
                title: ch.title,
                durationSec:
                  idx === 0 && audioDurationSec ? audioDurationSec : 180 + idx * 40,
                transcript:
                  idx === 0 && customScript
                    ? customScript
                    : ch.paragraphs.join(" "),
              })),
            }
          : undefined,
        coverImage,
        coverTheme: {
          bg: input.coverBg || "#6B5850",
          accent: "#AEDDBB",
          ink: "#F7FBF8",
          pattern: input.coverPattern || "arch",
        },
        chapters,
      };

      commitState((prev) => ({
        ...prev,
        books: [newBook, ...prev.books],
      }));

      pushToast({
        title: `Buku "${newBook.title}" ditambahkan`,
        description: `${newBook.totalCopies} eksemplar${
          newBook.hasAudiobook ? " • PDF + Audiobook" : " • PDF"
        } siap dipinjam.`,
        tone: "mint",
      });

      return { ok: true, message: "Buku baru berhasil diterbitkan ke katalog.", book: newBook };
    },
    [isAdmin, state.books, commitState, pushToast]
  );

  const updateBook = useCallback(
    (bookId: string, input: NewBookInput): AddBookResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat mengedit buku." };
      }
      const existing = getBookFromList(state.books, bookId);
      if (!existing) {
        return { ok: false, message: "Buku tidak ditemukan." };
      }

      const title = input.title.trim();
      const author = input.author.trim();
      const publisher = input.publisher.trim();
      const eisbn = input.eisbn.trim();
      const category = input.category.trim();
      const synopsis = input.synopsis.trim();

      if (!title || !author || !publisher || !eisbn || !category || !synopsis) {
        return { ok: false, message: "Lengkapi seluruh detail wajib buku." };
      }

      const duplicateEisbn = state.books.some(
        (b) =>
          b.id !== bookId &&
          b.eisbn.replace(/-/g, "") === eisbn.replace(/-/g, "")
      );
      if (duplicateEisbn) {
        return { ok: false, message: "Nomor EISBN sudah digunakan buku lain." };
      }

      const subtitle =
        input.subtitle.trim() || `Karya ${author} • Terbitan ${publisher}`;
      const customScript = input.audioScript?.trim();
      const nextCoverImage = input.coverImage?.trim() || undefined;
      const nextAudioSrc = input.audioSrc?.trim() || undefined;
      const nextAudioFileName = input.audioFileName?.trim() || undefined;
      const nextAudioDurationSec = input.audioDurationSec || undefined;

      if (existing.coverImage && existing.coverImage !== nextCoverImage) {
        void deleteMediaBlob(existing.coverImage);
      }
      if (
        existing.audiobook?.audioSrc &&
        existing.audiobook.audioSrc !== nextAudioSrc
      ) {
        void deleteMediaBlob(existing.audiobook.audioSrc);
      }

      const nextChapters =
        existing.chapters.length > 0
          ? existing.chapters
          : [
              {
                title: "Bab 1: Pengantar",
                paragraphs: [synopsis],
              },
            ];

      const updatedBook: Book = {
        ...existing,
        title,
        subtitle,
        author,
        publisher,
        year: Number(input.year) || existing.year,
        eisbn,
        category,
        pages: Math.max(24, Number(input.pages) || existing.pages),
        language: input.language.trim() || existing.language,
        totalCopies: Math.max(1, Math.min(20, Number(input.totalCopies) || 1)),
        synopsis,
        coverImage: nextCoverImage,
        coverTheme: {
          ...existing.coverTheme,
          bg: input.coverBg || existing.coverTheme.bg,
          pattern: input.coverPattern || existing.coverTheme.pattern,
        },
        hasAudiobook: Boolean(input.hasAudiobook),
        audiobook: input.hasAudiobook
          ? {
              narrator: input.narrator?.trim() || author,
              durationLabel:
                input.durationLabel?.trim() ||
                existing.audiobook?.durationLabel ||
                "3 j 30 m",
              audioSrc: nextAudioSrc,
              audioFileName: nextAudioFileName,
              audioDurationSec: nextAudioDurationSec,
              tracks: (existing.audiobook?.tracks?.length
                ? existing.audiobook.tracks
                : nextChapters.map((ch, idx) => ({
                    title: ch.title,
                    durationSec: 180 + idx * 40,
                    transcript: ch.paragraphs.join(" "),
                  }))
              ).map((tr, idx) =>
                idx === 0 && customScript
                  ? { ...tr, transcript: customScript }
                  : tr
              ),
            }
          : undefined,
      };

      commitState((prev) => ({
        ...prev,
        books: prev.books.map((b) => (b.id === bookId ? updatedBook : b)),
      }));

      pushToast({
        title: `Perubahan "${updatedBook.title}" disimpan`,
        description: `${updatedBook.totalCopies} eksemplar${
          updatedBook.hasAudiobook ? " • PDF + Audiobook" : " • PDF Saja"
        }.`,
        tone: "mint",
      });

      return { ok: true, message: "Detail buku berhasil diperbarui.", book: updatedBook };
    },
    [isAdmin, state.books, commitState, pushToast]
  );

  const deleteBook = useCallback(
    (bookId: string): ActionResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat menghapus buku." };
      }
      const book = getBookFromList(state.books, bookId);
      if (!book) return { ok: false, message: "Buku tidak ditemukan." };

      void deleteMediaBlob(book.coverImage);
      void deleteMediaBlob(book.audiobook?.audioSrc);

      commitState((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== bookId),
        loans: prev.loans.filter((l) => l.bookId !== bookId),
        queues: prev.queues.filter((q) => q.bookId !== bookId),
        reviews: prev.reviews.filter((r) => r.bookId !== bookId),
      }));

      pushToast({
        title: `Buku "${book.title}" dihapus`,
        description: "Koleksi telah dihapus dari katalog.",
        tone: "choco",
      });
      return { ok: true, message: "Buku berhasil dihapus." };
    },
    [isAdmin, state.books, commitState, pushToast]
  );

  // --- ADMIN GALLERY MANAGEMENT ---
  const addGalleryItem = useCallback(
    (input: NewGalleryInput): AddGalleryResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat menambah koleksi galeri." };
      }
      const title = input.title.trim();
      const creator = input.creator.trim();
      const category = input.category.trim();
      const location = input.location.trim();
      const callNumber = input.callNumber.trim();
      const description = input.description.trim();

      if (!title || !creator || !category || !callNumber || !description) {
        return {
          ok: false,
          message: "Lengkapi judul, pembuat, kategori, nomor panggil, dan deskripsi.",
        };
      }

      let id = `gal-${slugifyTitle(title)}`;
      if (state.galleryItems.some((g) => g.id === id)) {
        id = `${id}-${Date.now().toString(36).slice(-4)}`;
      }

      const newItem: GalleryItem = {
        id,
        title,
        creator,
        mediaType: input.mediaType,
        era: input.era,
        yearLabel: input.yearLabel.trim() || String(input.yearNumeric || 2026),
        yearNumeric: Number(input.yearNumeric) || 2026,
        category,
        location: location || "Arsip Kicchiev",
        formatSpec: input.formatSpec.trim() || "Citra Arsip Digital",
        sourceArchive: input.sourceArchive.trim() || "Koleksi Galeri Kicchiev",
        callNumber,
        rights: input.rights.trim() || "Koleksi Perpustakaan Kicchiev",
        description,
        bibliographicNotes:
          input.bibliographicNotes.trim() ||
          `Tercatat dalam Katalog Galeri Kicchiev (${callNumber}).`,
        imageSrc: input.imageSrc?.trim() || undefined,
        artworkMotif: input.artworkMotif || "reading-pavilion",
        palette:
          input.era === "bersejarah"
            ? { bg: "#5B4A41", accent: "#AEDDBB", ink: "#F7FBF8" }
            : { bg: "#385742", accent: "#AEDDBB", ink: "#F7FBF8" },
        createdAt: Date.now(),
      };

      commitState((prev) => ({
        ...prev,
        galleryItems: [newItem, ...prev.galleryItems],
      }));

      pushToast({
        title: `Koleksi galeri "${newItem.title}" ditambahkan`,
        description: `${newItem.mediaType.toUpperCase()} • ${newItem.callNumber}`,
        tone: "mint",
      });
      return {
        ok: true,
        message: "Koleksi foto/citra berhasil diterbitkan ke Katalog Galeri.",
        item: newItem,
      };
    },
    [isAdmin, state.galleryItems, commitState, pushToast]
  );

  const updateGalleryItem = useCallback(
    (itemId: string, input: NewGalleryInput): AddGalleryResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat mengedit koleksi galeri." };
      }
      const existing = state.galleryItems.find((g) => g.id === itemId);
      if (!existing) {
        return { ok: false, message: "Item galeri tidak ditemukan." };
      }
      const title = input.title.trim();
      const creator = input.creator.trim();
      const category = input.category.trim();
      const callNumber = input.callNumber.trim();
      const description = input.description.trim();

      if (!title || !creator || !category || !callNumber || !description) {
        return { ok: false, message: "Lengkapi seluruh bidang wajib bibliografi." };
      }

      const nextImageSrc = input.imageSrc?.trim() || undefined;
      if (existing.imageSrc && existing.imageSrc !== nextImageSrc) {
        void deleteMediaBlob(existing.imageSrc);
      }

      const updated: GalleryItem = {
        ...existing,
        title,
        creator,
        mediaType: input.mediaType,
        era: input.era,
        yearLabel: input.yearLabel.trim() || String(input.yearNumeric || existing.yearNumeric),
        yearNumeric: Number(input.yearNumeric) || existing.yearNumeric,
        category,
        location: input.location.trim() || existing.location,
        formatSpec: input.formatSpec.trim() || existing.formatSpec,
        sourceArchive: input.sourceArchive.trim() || existing.sourceArchive,
        callNumber,
        rights: input.rights.trim() || existing.rights,
        description,
        bibliographicNotes:
          input.bibliographicNotes.trim() || existing.bibliographicNotes,
        imageSrc: nextImageSrc,
        artworkMotif: input.artworkMotif || existing.artworkMotif,
      };

      commitState((prev) => ({
        ...prev,
        galleryItems: prev.galleryItems.map((g) => (g.id === itemId ? updated : g)),
      }));

      pushToast({
        title: `Galeri "${updated.title}" diperbarui`,
        description: updated.callNumber,
        tone: "mint",
      });
      return { ok: true, message: "Koleksi galeri berhasil diperbarui.", item: updated };
    },
    [isAdmin, state.galleryItems, commitState, pushToast]
  );

  const deleteGalleryItem = useCallback(
    (itemId: string): ActionResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat menghapus item galeri." };
      }
      const existing = state.galleryItems.find((g) => g.id === itemId);
      if (!existing) return { ok: false, message: "Item galeri tidak ditemukan." };
      void deleteMediaBlob(existing.imageSrc);

      commitState((prev) => ({
        ...prev,
        galleryItems: prev.galleryItems.filter((g) => g.id !== itemId),
      }));
      pushToast({
        title: `Item galeri "${existing.title}" dihapus`,
        tone: "choco",
      });
      return { ok: true, message: "Koleksi galeri berhasil dihapus." };
    },
    [isAdmin, state.galleryItems, commitState, pushToast]
  );

  // --- ASK LIBRARIAN & USER REPORTS ---
  const submitLibrarianTicket = useCallback(
    (input: NewLibrarianTicketInput): SubmitTicketResult => {
      const senderName =
        currentUser?.name || input.senderName.trim() || "Pengunjung Kicchiev";
      const senderEmail =
        currentUser?.email || input.senderEmail.trim() || "tamu@kicchiev.id";
      const subject = input.subject.trim();
      const message = input.message.trim();

      if (subject.length < 4 || message.length < 8) {
        return {
          ok: false,
          message: "Isi subjek (min. 4 karakter) dan pesan/pertanyaan (min. 8 karakter).",
        };
      }

      const now = Date.now();
      const newTicket: LibrarianTicket = {
        id: makeId("ticket"),
        userId: currentUser?.id ?? null,
        senderName,
        senderEmail,
        category: input.category,
        subject,
        message,
        relatedItemTitle: input.relatedItemTitle?.trim() || undefined,
        status: "menunggu",
        createdAt: now,
      };

      const isReport =
        input.category === "Laporan Pengguna" ||
        input.category === "Keamanan & Akun";

      const adminNotif: NotificationItem = {
        id: makeId("notif-adm-tkt"),
        userId: ADMIN_USER_ID,
        type: isReport ? "admin_user_report" : "admin_librarian_question",
        bookId: newTicket.id,
        bookTitle: isReport
          ? `Laporan Pengguna • ${senderName}`
          : `Tanya Pustakawan • ${senderName}`,
        message: `[${input.category}] ${subject}: "${message.slice(0, 100)}${
          message.length > 100 ? "..." : ""
        }"`,
        createdAt: now,
        read: false,
        linkUrl: "/admin?tab=pesan",
        severity: isReport ? "alert" : "warning",
      };

      commitState((prev) => ({
        ...prev,
        librarianTickets: [newTicket, ...prev.librarianTickets],
        notifications: [adminNotif, ...prev.notifications].slice(0, 120),
      }));

      pushToast({
        title: isReport ? "Laporan dikirim ke Admin" : "Pertanyaan dikirim ke Pustakawan",
        description: "Pesan Anda telah dicatat dan notifikasi dikirim ke tim Admin.",
        tone: "mint",
      });
      return {
        ok: true,
        message: isReport
          ? "Laporan Anda telah diterima Admin."
          : "Pertanyaan terkirim ke Pustakawan!",
        ticket: newTicket,
      };
    },
    [currentUser, commitState, pushToast]
  );

  const replyLibrarianTicket = useCallback(
    (ticketId: string, replyMessage: string): ActionResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat membalas pesan." };
      }
      const cleanReply = replyMessage.trim();
      if (cleanReply.length < 4) {
        return { ok: false, message: "Tuliskan balasan minimal 4 karakter." };
      }
      const target = state.librarianTickets.find((t) => t.id === ticketId);
      if (!target) {
        return { ok: false, message: "Tiket pertanyaan tidak ditemukan." };
      }

      const now = Date.now();
      const adminName = currentUser?.name || "Admin Kicchiev";

      commitState((prev) => {
        const userNotif: NotificationItem[] = target.userId
          ? [
              {
                id: makeId("notif-reply"),
                userId: target.userId,
                type: "librarian_reply",
                bookId: target.id,
                bookTitle: `Balasan Pustakawan • ${target.subject}`,
                message: `${adminName}: "${cleanReply.slice(0, 120)}${
                  cleanReply.length > 120 ? "..." : ""
                }"`,
                createdAt: now,
                read: false,
                linkUrl: "/tanya-pustakawan",
                severity: "info",
              },
            ]
          : [];

        return {
          ...prev,
          librarianTickets: prev.librarianTickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: "dibalas" as const,
                  reply: {
                    adminName,
                    message: cleanReply,
                    repliedAt: now,
                  },
                }
              : t
          ),
          notifications: [...userNotif, ...prev.notifications].slice(0, 120),
        };
      });

      pushToast({
        title: "Balasan dikirim ke pengguna",
        description: target.userId
          ? `Notifikasi balasan dikirim ke ${target.senderName}.`
          : "Status tiket diperbarui.",
        tone: "mint",
      });
      return { ok: true, message: "Balasan berhasil dikirim." };
    },
    [isAdmin, state.librarianTickets, currentUser, commitState, pushToast]
  );

  const resolveLibrarianTicket = useCallback(
    (ticketId: string): ActionResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat menutup tiket." };
      }
      commitState((prev) => ({
        ...prev,
        librarianTickets: prev.librarianTickets.map((t) =>
          t.id === ticketId ? { ...t, status: "selesai" as const } : t
        ),
      }));
      pushToast({ title: "Tiket ditandai selesai", tone: "choco" });
      return { ok: true, message: "Tiket ditandai selesai." };
    },
    [isAdmin, commitState, pushToast]
  );

  // --- BORROWING & QUEUE ---
  const borrowBook = useCallback(
    (bookId: string): ActionResult => {
      if (isAdmin) {
        pushToast({
          title: "Mode Admin",
          description: "Akun Admin tidak diperbolehkan meminjam buku.",
          tone: "choco",
        });
        return { ok: false, message: "Akun Admin tidak dapat meminjam buku." };
      }
      if (!state.currentUserId) {
        return { ok: false, message: "Silakan masuk terlebih dahulu untuk meminjam buku." };
      }
      const book = getBookFromList(state.books, bookId);
      if (!book) {
        return { ok: false, message: "Buku tidak ditemukan." };
      }

      const now = Date.now();
      const fresh = reconcileState(state, now).state;
      const userId = fresh.currentUserId!;
      const borrowerName =
        fresh.users.find((u) => u.id === userId)?.name || "Pembaca";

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
        message: `Peminjaman Eksemplar #${copyNumber} berhasil di-ACC! Akses PDF${
          book.hasAudiobook ? " & Audiobook" : ""
        } aktif selama 7 hari.`,
        createdAt: now,
        read: false,
        linkUrl: `/baca/${bookId}`,
        severity: "info",
      };

      const remainingAfter = availability.availableCopies - 1;
      const adminNotifs: NotificationItem[] = [
        {
          id: makeId("notif-adm-loan"),
          userId: ADMIN_USER_ID,
          type: "admin_loan_activity",
          bookId,
          bookTitle: `Peminjaman Baru • ${book.title}`,
          message: `${borrowerName} meminjam Copy #${copyNumber}. Sisa tersedia: ${remainingAfter}/${book.totalCopies}.`,
          createdAt: now,
          read: false,
          linkUrl: "/admin?tab=ringkasan",
          severity: "info",
        },
      ];

      if (remainingAfter === 0) {
        adminNotifs.push({
          id: makeId("notif-adm-stock"),
          userId: ADMIN_USER_ID,
          type: "admin_low_stock",
          bookId,
          bookTitle: `Stok Habis • ${book.title}`,
          message: `Semua ${book.totalCopies} eksemplar "${book.title}" kini sedang dipinjam. Peminjam baru akan masuk antrean.`,
          createdAt: now,
          read: false,
          linkUrl: `/buku/${bookId}`,
          severity: "warning",
        });
      }

      commitState((prev) => ({
        ...prev,
        loans: [newLoan, ...prev.loans],
        queues: prev.queues.filter((q) => !(q.bookId === bookId && q.userId === userId)),
        notifications: [...adminNotifs, notif, ...prev.notifications].slice(0, 120),
      }));

      pushToast({
        title: `Berhasil meminjam "${book.title}"`,
        description: `Eksemplar #${copyNumber} aktif 7 hari${
          book.hasAudiobook ? " (PDF & Audiobook)" : " (PDF)"
        }.`,
        tone: "mint",
      });
      return { ok: true, message: "Peminjaman berhasil! Selamat membaca." };
    },
    [isAdmin, state, commitState, pushToast]
  );

  const joinQueue = useCallback(
    (bookId: string): ActionResult => {
      if (isAdmin) {
        pushToast({
          title: "Mode Admin",
          description: "Akun Admin tidak diperbolehkan masuk antrean buku.",
          tone: "choco",
        });
        return { ok: false, message: "Akun Admin tidak dapat mengantre buku." };
      }
      if (!state.currentUserId) {
        return { ok: false, message: "Silakan masuk terlebih dahulu untuk masuk antrean." };
      }
      const book = getBookFromList(state.books, bookId);
      if (!book) return { ok: false, message: "Buku tidak ditemukan." };

      const now = Date.now();
      const fresh = reconcileState(state, now).state;
      const userId = fresh.currentUserId!;
      const borrowerName =
        fresh.users.find((u) => u.id === userId)?.name || "Pembaca";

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
        type: "queue_joined",
        bookId,
        bookTitle: book.title,
        message: `Anda masuk antrean posisi #${position}. Akses otomatis aktif saat ada eksemplar yang kembali.`,
        createdAt: now,
        read: false,
        linkUrl: "/rak-saya?tab=antrean",
        severity: "info",
      };

      const adminNotifs: NotificationItem[] =
        position >= 2
          ? [
              {
                id: makeId("notif-adm-q"),
                userId: ADMIN_USER_ID,
                type: "admin_low_stock",
                bookId,
                bookTitle: `Antrean Menumpuk • ${book.title}`,
                message: `${borrowerName} masuk antrean #${position} untuk "${book.title}" (0/${book.totalCopies} tersedia). Pertimbangkan menambah eksemplar.`,
                createdAt: now,
                read: false,
                linkUrl: `/admin?tab=buku&edit=${bookId}`,
                severity: "warning",
              },
            ]
          : [];

      commitState((prev) => ({
        ...prev,
        queues: [...prev.queues, entry],
        notifications: [...adminNotifs, notif, ...prev.notifications].slice(0, 120),
      }));

      pushToast({
        title: `Masuk Antrean #${position}`,
        description: `${book.title} akan otomatis terbuka saat giliran Anda di-ACC.`,
        tone: "mint",
      });
      return { ok: true, message: `Anda terdaftar di posisi antrean #${position}.` };
    },
    [isAdmin, state, borrowBook, commitState, pushToast]
  );

  const cancelQueue = useCallback(
    (bookId: string): ActionResult => {
      if (!state.currentUserId) {
        return { ok: false, message: "Anda belum masuk." };
      }
      const book = getBookFromList(state.books, bookId);
      const userId = state.currentUserId;
      commitState((prev) => ({
        ...prev,
        queues: prev.queues.filter((q) => !(q.bookId === bookId && q.userId === userId)),
      }));
      pushToast({
        title: "Antrean dibatalkan",
        description: book ? `Keluar dari antrean "${book.title}".` : undefined,
        tone: "choco",
      });
      return { ok: true, message: "Antrean berhasil dibatalkan." };
    },
    [state.currentUserId, state.books, commitState, pushToast]
  );

  const returnBook = useCallback(
    (loanId: string): ActionResult => {
      const target = state.loans.find((l) => l.id === loanId);
      if (!target) return { ok: false, message: "Data peminjaman tidak ditemukan." };
      const book = getBookFromList(state.books, target.bookId);
      const borrowerName =
        state.users.find((u) => u.id === target.userId)?.name || "Pembaca";
      const now = Date.now();

      const userReturnNotif: NotificationItem = {
        id: makeId("notif-ret"),
        userId: target.userId,
        type: "book_returned",
        bookId: target.bookId,
        bookTitle: book?.title || target.bookId,
        message: `Pengembalian Copy #${target.copyNumber} tercatat. Terima kasih telah mengembalikan tepat waktu!`,
        createdAt: now,
        read: false,
        linkUrl: "/rak-saya?tab=riwayat",
        severity: "info",
      };

      const adminReturnNotif: NotificationItem = {
        id: makeId("notif-adm-ret"),
        userId: ADMIN_USER_ID,
        type: "admin_loan_activity",
        bookId: target.bookId,
        bookTitle: `Pengembalian Buku • ${book?.title || target.bookId}`,
        message: `${borrowerName} mengembalikan Copy #${target.copyNumber}. Eksemplar kembali tersedia / diproses ke antrean.`,
        createdAt: now,
        read: false,
        linkUrl: "/admin?tab=ringkasan",
        severity: "info",
      };

      commitState((prev) => ({
        ...prev,
        loans: prev.loans.map((l) =>
          l.id === loanId
            ? { ...l, status: "returned" as const, returnedAt: now }
            : l
        ),
        notifications: [adminReturnNotif, userReturnNotif, ...prev.notifications].slice(
          0,
          120
        ),
      }));

      pushToast({
        title: "Buku dikembalikan",
        description: book
          ? `"${book.title}" dikembalikan ke rak dan antrean berikutnya diproses.`
          : undefined,
        tone: "choco",
      });
      return { ok: true, message: "Buku berhasil dikembalikan." };
    },
    [state.loans, state.books, state.users, commitState, pushToast]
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
        return {
          ok: false,
          message: "Tuliskan komentar minimal 8 karakter agar membantu pembaca lain.",
        };
      }

      const hasBorrowed = state.loans.some(
        (l) => l.bookId === payload.bookId && l.userId === user.id
      );
      const book = getBookFromList(state.books, payload.bookId);
      const now = Date.now();

      commitState((prev) => {
        const adminRevNotif: NotificationItem = {
          id: makeId("notif-adm-rev"),
          userId: ADMIN_USER_ID,
          type: "admin_new_review",
          bookId: payload.bookId,
          bookTitle: `Ulasan Baru (${payload.rating}★) • ${book?.title || payload.bookId}`,
          message: `${user.name} memberi ${payload.rating}★: "${title}" — ${comment.slice(
            0,
            80
          )}${comment.length > 80 ? "..." : ""}`,
          createdAt: now,
          read: false,
          linkUrl: `/buku/${payload.bookId}#ulasan`,
          severity: payload.rating <= 2 ? "warning" : "info",
        };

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
            createdAt: now,
            verifiedBorrower: hasBorrowed || updated[existingIndex].verifiedBorrower,
          };
          return {
            ...prev,
            reviews: updated,
            notifications: [adminRevNotif, ...prev.notifications].slice(0, 120),
          };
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
          createdAt: now,
          verifiedBorrower: hasBorrowed,
          helpfulUserIds: [],
        };
        return {
          ...prev,
          reviews: [newReview, ...prev.reviews],
          notifications: [adminRevNotif, ...prev.notifications].slice(0, 120),
        };
      });

      pushToast({
        title: `Ulasan ${payload.rating} bintang tersimpan`,
        description: `Kategori penilaian: ${RATING_META[payload.rating].label}`,
        tone: "mint",
      });
      return { ok: true, message: "Ulasan Anda telah dipublikasikan." };
    },
    [state.currentUserId, state.users, state.loans, state.books, commitState, pushToast]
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
      pushToast({ title: "Ulasan dihapus", tone: "choco" });
    },
    [state.currentUserId, commitState, pushToast]
  );

  const toggleHelpful = useCallback(
    (reviewId: string) => {
      if (!state.currentUserId) {
        pushToast({
          title: "Masuk untuk menandai ulasan membantu",
          tone: "choco",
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

  const adminReleaseLoan = useCallback(
    (loanId: string): ActionResult => {
      if (!isAdmin) {
        return { ok: false, message: "Hanya admin yang dapat mengelola peminjaman." };
      }
      const target = state.loans.find((l) => l.id === loanId && l.status === "active");
      if (!target) return { ok: false, message: "Peminjaman aktif tidak ditemukan." };
      const book = getBookFromList(state.books, target.bookId);

      commitState((prev) => ({
        ...prev,
        loans: prev.loans.map((l) =>
          l.id === loanId
            ? { ...l, status: "returned" as const, returnedAt: Date.now() }
            : l
        ),
      }));

      pushToast({
        title: "Peminjaman diselesaikan",
        description: book
          ? `Eksemplar #${target.copyNumber} "${book.title}" telah dilepaskan ke rak.`
          : "Eksemplar telah dikembalikan.",
        tone: "mint",
      });
      return { ok: true, message: "Peminjaman berhasil diselesaikan." };
    },
    [isAdmin, state.loans, state.books, commitState, pushToast]
  );

  // --- SELECTORS ---
  const getBookAvailability = useCallback(
    (bookId: string): BookAvailability => {
      const book = getBookFromList(state.books, bookId);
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
    [state.books, state.loans, state.queues, hydrated, clockNow]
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
      state.users.find((u) => u.id === userId)?.name || "Anggota Kicchiev",
    [state.users]
  );

  const value: LibraryContextValue = {
    hydrated,
    state,
    books: state.books,
    galleryItems: state.galleryItems,
    librarianTickets: state.librarianTickets,
    categories,
    galleryCategories,
    currentUser,
    isAdmin,
    toasts,
    dismissToast,
    pushToast,
    login,
    register,
    logout,
    reportUnauthorizedAccess,
    addBook,
    updateBook,
    deleteBook,
    adminReleaseLoan,
    addGalleryItem,
    updateGalleryItem,
    deleteGalleryItem,
    submitLibrarianTicket,
    replyLibrarianTicket,
    resolveLibrarianTicket,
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
    runReconcileNow,
    getBookById,
    getGalleryItemById,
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
