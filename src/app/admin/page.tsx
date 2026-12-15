"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  BookPlus,
  Clock,
  Headphones,
  ImagePlus,
  Layers,
  Lock,
  MessageSquare,
  Music2,
  Pencil,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { useLibrary } from "@/context/LibraryContext";
import { formatShortDate } from "@/lib/format";
import { saveMediaBlob } from "@/lib/media-store";
import { useMediaUrl } from "@/lib/use-media-url";
import type { Book, CoverPattern } from "@/types/library";

type AdminTab = "ringkasan" | "buku" | "pengguna";

const PRESET_COVERS = [
  { label: "Choco Klasik", bg: "#6B5850" },
  { label: "Mint Hutan", bg: "#385742" },
  { label: "Choco Gelap", bg: "#4A3C36" },
  { label: "Sage Dalam", bg: "#2F4A39" },
];

const PATTERNS: { value: CoverPattern; label: string }[] = [
  { value: "arch", label: "Lengkungan" },
  { value: "botanical", label: "Botani" },
  { value: "geometric", label: "Geometris" },
  { value: "celestial", label: "Bintang" },
  { value: "wave", label: "Gelombang" },
  { value: "grid", label: "Grid" },
];

const CATEGORY_OPTIONS = [
  "Fiksi & Sastra",
  "Teknologi & Komputer",
  "Sejarah & Budaya",
  "Bisnis & Ekonomi",
  "Sains & Pengetahuan",
  "Pengembangan Diri",
  "Filsafat & Psikologi",
  "Desain & Seni",
];

function formatDurationHuman(seconds: number): string {
  const s = Math.max(1, Math.round(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs} j ${mins} m`;
  if (mins > 0) return `${mins} m ${secs} d`;
  return `${secs} detik`;
}

function readAudioDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    const probe = document.createElement("audio");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      const dur = Number.isFinite(probe.duration) ? probe.duration : undefined;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    probe.src = url;
  });
}

function AdminInner({
  initialTab,
  editBook,
}: {
  initialTab: AdminTab;
  editBook?: Book;
}) {
  const router = useRouter();
  const {
    hydrated,
    isAdmin,
    state,
    books,
    addBook,
    updateBook,
    deleteBook,
    adminReleaseLoan,
    getBookAvailability,
    getBookRatingStats,
    getBookById,
    getUserName,
    pushToast,
  } = useLibrary();

  const [tab, setTab] = useState<AdminTab>(initialTab);

  // Add / Edit Book Form State
  const [title, setTitle] = useState(editBook?.title ?? "");
  const [subtitle, setSubtitle] = useState(editBook?.subtitle ?? "");
  const [author, setAuthor] = useState(editBook?.author ?? "");
  const [publisher, setPublisher] = useState(editBook?.publisher ?? "");
  const [year, setYear] = useState(editBook?.year ?? 2026);
  const [eisbn, setEisbn] = useState(editBook?.eisbn ?? "");
  const [category, setCategory] = useState(
    editBook?.category ?? CATEGORY_OPTIONS[0]
  );
  const [pages, setPages] = useState(editBook?.pages ?? 220);
  const [language, setLanguage] = useState(editBook?.language ?? "Indonesia");
  const [totalCopies, setTotalCopies] = useState(editBook?.totalCopies ?? 3);
  const [synopsis, setSynopsis] = useState(editBook?.synopsis ?? "");

  // Cover Photo State
  const [coverImage, setCoverImage] = useState(editBook?.coverImage ?? "");
  const [coverBg, setCoverBg] = useState(editBook?.coverTheme.bg ?? "#6B5850");
  const [coverPattern, setCoverPattern] = useState<CoverPattern>(
    editBook?.coverTheme.pattern ?? "arch"
  );

  // Audiobook State
  const [hasAudiobook, setHasAudiobook] = useState(
    editBook ? editBook.hasAudiobook : true
  );
  const [narrator, setNarrator] = useState(
    editBook?.audiobook?.narrator ?? ""
  );
  const [durationLabel, setDurationLabel] = useState(
    editBook?.audiobook?.durationLabel ?? "3 j 30 m"
  );
  const [audioScript, setAudioScript] = useState(
    editBook?.audiobook?.tracks?.[0]?.transcript ?? ""
  );
  const [audioSrc, setAudioSrc] = useState(
    editBook?.audiobook?.audioSrc ?? ""
  );
  const [audioFileName, setAudioFileName] = useState(
    editBook?.audiobook?.audioFileName ?? ""
  );
  const [audioDurationSec, setAudioDurationSec] = useState<number | undefined>(
    editBook?.audiobook?.audioDurationSec
  );

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedBookId, setSavedBookId] = useState<string | null>(null);

  const resolvedAudioPreview = useMediaUrl(audioSrc || undefined);

  const stats = useMemo(() => {
    const totalUsers = state.users.length;
    const adminCount = state.users.filter((u) => u.role === "admin").length;
    const readerCount = totalUsers - adminCount;

    const totalBooks = books.length;
    const totalCopiesAll = books.reduce((sum, b) => sum + b.totalCopies, 0);
    const audiobookCount = books.filter((b) => b.hasAudiobook).length;

    const activeLoans = state.loans.filter((l) => l.status === "active");
    const returnedLoans = state.loans.filter((l) => l.status === "returned");
    const expiredLoans = state.loans.filter((l) => l.status === "expired");
    const activeQueues = state.queues;

    const totalReviews = state.reviews.length;
    const avgRating =
      totalReviews > 0
        ? (
            state.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(1)
        : "0.0";

    const topBooks = [...books]
      .map((b) => {
        const av = getBookAvailability(b.id);
        return {
          book: b,
          activeCount: av.activeCount,
          queueCount: av.queueCount,
          demand: av.activeCount + av.queueCount,
        };
      })
      .sort((a, b) => b.demand - a.demand)
      .slice(0, 6);

    const categoryMap = new Map<string, number>();
    for (const b of books) {
      categoryMap.set(b.category, (categoryMap.get(b.category) || 0) + 1);
    }
    const categoryStats = Array.from(categoryMap.entries()).sort(
      (a, b) => b[1] - a[1]
    );

    return {
      totalUsers,
      adminCount,
      readerCount,
      totalBooks,
      totalCopiesAll,
      audiobookCount,
      activeLoans,
      returnedCount: returnedLoans.length,
      expiredCount: expiredLoans.length,
      activeQueues,
      totalReviews,
      avgRating,
      topBooks,
      categoryStats,
    };
  }, [state.users, state.loans, state.queues, state.reviews, books, getBookAvailability]);

  const previewBook: Book = {
    id: editBook?.id || "preview-book",
    title: title.trim() || "Judul Buku Baru",
    subtitle: subtitle.trim() || "Subjudul buku digital",
    author: author.trim() || "Nama Pengarang",
    publisher: publisher.trim() || "Penerbit Kicchiev",
    year: year || 2026,
    eisbn: eisbn.trim() || "978-623-0000-00-0",
    category,
    pages: pages || 200,
    language: language || "Indonesia",
    totalCopies: totalCopies || 1,
    synopsis: synopsis.trim() || "Sinopsis singkat koleksi buku.",
    pdfUrl: editBook?.pdfUrl || "generated",
    featured: true,
    hasAudiobook,
    coverImage: coverImage.trim() || undefined,
    coverTheme: {
      bg: coverBg,
      accent: "#AEDDBB",
      ink: "#F7FBF8",
      pattern: coverPattern,
    },
    chapters: [],
  };

  if (!hydrated) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#88766E]">
        Memuat Dashboard Admin...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="rounded-3xl bg-white border border-[#D7E6DC] p-8 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FBECE9] text-[#A64438] flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#4A3C36]">
              Akses Khusus Admin Kicchiev
            </h1>
            <p className="text-sm text-[#6B5850]">
              Masuk dengan akun Admin untuk menambah/mengedit koleksi buku,
              mengunggah sampul & audio, dan melihat statistik perpustakaan.
            </p>
          </div>
          <Link
            href="/masuk?next=/admin"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
          >
            <ShieldCheck className="w-4 h-4 text-[#AEDDBB]" />
            Masuk Sebagai Admin
          </Link>
        </div>
      </div>
    );
  }

  const handleGenerateEisbn = () => {
    const partA = Math.floor(1000 + Math.random() * 8999);
    const partB = Math.floor(10 + Math.random() * 89);
    const check = Math.floor(Math.random() * 9);
    setEisbn(`978-623-${partA}-${partB}-${check}`);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const ref = await saveMediaBlob(
        `cover-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file
      );
      setCoverImage(ref);
      pushToast({
        title: "Foto sampul diunggah",
        description: file.name,
        tone: "mint",
      });
    } catch {
      setFormError("Gagal menyimpan file sampul gambar.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    try {
      const detectedDuration = await readAudioDuration(file);
      const ref = await saveMediaBlob(
        `audio-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file
      );
      setAudioSrc(ref);
      setAudioFileName(file.name);
      if (detectedDuration) {
        setAudioDurationSec(Math.round(detectedDuration));
        setDurationLabel(formatDurationHuman(detectedDuration));
      }
      pushToast({
        title: "File audio diunggah",
        description: `${file.name} siap diputar saat buku dipinjam.`,
        tone: "mint",
      });
    } catch {
      setFormError("Gagal menyimpan file audio.");
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleCancelEdit = () => {
    router.push("/admin?tab=buku");
  };

  const handleSubmitBook = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedBookId(null);

    const payload = {
      title,
      subtitle,
      author,
      publisher,
      year,
      eisbn,
      category,
      pages,
      language,
      totalCopies,
      synopsis,
      hasAudiobook,
      narrator,
      durationLabel,
      audioScript,
      audioSrc: audioSrc || undefined,
      audioFileName: audioFileName || undefined,
      audioDurationSec,
      coverImage: coverImage || undefined,
      coverBg,
      coverPattern,
    };

    const res = editBook
      ? updateBook(editBook.id, payload)
      : addBook(payload);

    if (!res.ok) {
      setFormError(res.message);
      return;
    }

    setSavedBookId(res.book?.id || null);

    if (editBook) {
      router.push("/admin?tab=buku");
    } else {
      setTitle("");
      setSubtitle("");
      setAuthor("");
      setPublisher("");
      setEisbn("");
      setSynopsis("");
      setCoverImage("");
      setNarrator("");
      setAudioScript("");
      setAudioSrc("");
      setAudioFileName("");
      setAudioDurationSec(undefined);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: "ringkasan", label: "Ringkasan Data", icon: BarChart3 },
    { id: "buku", label: `Tambah & Kelola Buku (${books.length})`, icon: BookPlus },
    { id: "pengguna", label: `Pengguna & Peminjam (${stats.totalUsers})`, icon: Users },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Panel Admin Kicchiev
          </span>
          <h1 className="font-display text-3xl font-bold text-[#4A3C36]">
            Statistik & Manajemen Koleksi
          </h1>
        </div>
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#D7E6DC] text-xs font-bold text-[#6B5850] hover:bg-[#EDF6EF] self-start sm:self-auto"
        >
          <BookOpen className="w-4 h-4" />
          Lihat Katalog Publik
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? "bg-[#AEDDBB] border-[#84BE96] text-[#234730]"
                  : "bg-white border-[#D7E6DC] text-[#6B5850] hover:bg-[#EDF6EF]"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS OVERVIEW (UNIFORM WHITE KPI CARDS) */}
      {tab === "ringkasan" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl bg-white border border-[#D7E6DC] p-5 space-y-1">
              <p className="text-xs font-bold text-[#88766E] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#6B5850]" />
                Total Pengguna
              </p>
              <p className="font-display text-3xl font-bold text-[#4A3C36]">
                {stats.totalUsers}
              </p>
              <p className="text-[11px] text-[#6B5850]">
                {stats.readerCount} Pembaca • {stats.adminCount} Admin
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#D7E6DC] p-5 space-y-1">
              <p className="text-xs font-bold text-[#88766E] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#6B5850]" />
                Koleksi Buku
              </p>
              <p className="font-display text-3xl font-bold text-[#4A3C36]">
                {stats.totalBooks}
              </p>
              <p className="text-[11px] text-[#6B5850]">
                {stats.totalCopiesAll} Total Eksemplar
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#D7E6DC] p-5 space-y-1">
              <p className="text-xs font-bold text-[#88766E] flex items-center gap-1.5">
                <Headphones className="w-4 h-4 text-[#6B5850]" />
                Versi Audiobook
              </p>
              <p className="font-display text-3xl font-bold text-[#4A3C36]">
                {stats.audiobookCount}
              </p>
              <p className="text-[11px] text-[#6B5850]">
                {stats.totalBooks - stats.audiobookCount} Buku PDF Saja
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#D7E6DC] p-5 space-y-1">
              <p className="text-xs font-bold text-[#88766E] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#6B5850]" />
                Sedang Dipinjam
              </p>
              <p className="font-display text-3xl font-bold text-[#4A3C36]">
                {stats.activeLoans.length}
              </p>
              <p className="text-[11px] text-[#6B5850]">
                {stats.returnedCount} kembali • {stats.expiredCount} habis 7 hari
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#D7E6DC] p-5 space-y-1">
              <p className="text-xs font-bold text-[#88766E] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#6B5850]" />
                Antrean & Ulasan
              </p>
              <p className="font-display text-3xl font-bold text-[#4A3C36]">
                {stats.activeQueues.length}
              </p>
              <p className="text-[11px] text-[#6B5850] flex items-center gap-1">
                <MessageSquare className="w-3 h-3" />
                {stats.totalReviews} ulasan (★ {stats.avgRating})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#4A3C36]">
                Koleksi Paling Banyak Dipinjam & Diantrekan
              </h2>
              <div className="space-y-3">
                {stats.topBooks.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round((item.demand / Math.max(1, item.book.totalCopies + 2)) * 100)
                  );
                  return (
                    <div key={item.book.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <Link
                          href={`/buku/${item.book.id}`}
                          className="font-bold text-[#4A3C36] hover:underline truncate"
                        >
                          {item.book.title}
                        </Link>
                        <span className="font-mono-code text-[#6B5850] shrink-0 ml-2">
                          {item.activeCount}/{item.book.totalCopies} pinjam •{" "}
                          {item.queueCount} antre
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#EDF6EF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#6B5850]"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#4A3C36]">
                Sebaran Kategori
              </h2>
              <div className="space-y-2.5">
                {stats.categoryStats.map(([cat, count]) => (
                  <div key={cat} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-[#4A3C36] truncate">
                      {cat}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#AEDDBB] text-[#234730] font-mono-code font-bold shrink-0">
                      {count} judul
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-4 overflow-x-auto">
            <h2 className="font-display text-xl font-bold text-[#4A3C36]">
              Peminjam Aktif Saat Ini ({stats.activeLoans.length})
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D7E6DC] text-[#88766E]">
                  <th className="py-2.5 pr-4">Peminjam</th>
                  <th className="py-2.5 pr-4">Judul Buku</th>
                  <th className="py-2.5 pr-4">Copy</th>
                  <th className="py-2.5 pr-4">Pinjam</th>
                  <th className="py-2.5 pr-4">Batas 7 Hari</th>
                  <th className="py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7E6DC]/60">
                {stats.activeLoans.map((loan) => {
                  const b = getBookById(loan.bookId);
                  return (
                    <tr key={loan.id}>
                      <td className="py-2.5 pr-4 font-bold text-[#4A3C36]">
                        {getUserName(loan.userId)}
                      </td>
                      <td className="py-2.5 pr-4 text-[#6B5850]">
                        {b ? b.title : loan.bookId}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-code">
                        #{loan.copyNumber}
                      </td>
                      <td className="py-2.5 pr-4 text-[#88766E]">
                        {formatShortDate(loan.borrowedAt)}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-code text-[#234730]">
                        {formatShortDate(loan.expiresAt)}
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => adminReleaseLoan(loan.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#EDF6EF] border border-[#D7E6DC] text-[#234730] font-bold hover:bg-[#AEDDBB] transition cursor-pointer"
                        >
                          Selesaikan
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ADD / EDIT & MANAGE BOOKS */}
      {tab === "buku" && (
        <div className="space-y-8">
          <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form onSubmit={handleSubmitBook} className="lg:col-span-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#4A3C36]">
                    {editBook ? `Edit Buku: ${editBook.title}` : "Tambah Koleksi Buku Baru"}
                  </h2>
                  {editBook && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FBECE9] text-[#A64438] text-xs font-bold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Batal Edit
                    </button>
                  )}
                </div>

                {formError && (
                  <div className="rounded-xl bg-[#FBECE9] border border-[#E5B5AE] px-4 py-3 text-xs font-semibold text-[#A64438]">
                    {formError}
                  </div>
                )}

                {savedBookId && (
                  <div className="rounded-xl bg-[#AEDDBB]/50 border border-[#84BE96] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#234730]">
                    <span>Koleksi buku berhasil disimpan!</span>
                    <Link
                      href={`/buku/${savedBookId}`}
                      className="underline hover:opacity-80"
                    >
                      Buka Halaman Buku →
                    </Link>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#4A3C36]">
                      Judul Buku *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="mis. Jejak Minimalis Nusantara"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#4A3C36]">
                      Subjudul
                    </label>
                    <input
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="mis. Panduan Desain Ruang Tenang"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#4A3C36]">
                      Pengarang *
                    </label>
                    <input
                      type="text"
                      required
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="mis. Dian Kartika"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#4A3C36]">
                      Penerbit *
                    </label>
                    <input
                      type="text"
                      required
                      value={publisher}
                      onChange={(e) => setPublisher(e.target.value)}
                      placeholder="mis. Kicchiev Press"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#4A3C36]">
                      EISBN *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={eisbn}
                        onChange={(e) => setEisbn(e.target.value)}
                        placeholder="978-623-xxxx-xx-x"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] font-mono-code text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
                      />
                      <button
                        type="button"
                        onClick={handleGenerateEisbn}
                        className="px-3 py-2 rounded-xl bg-[#EDF6EF] border border-[#D7E6DC] text-xs font-bold text-[#234730] hover:bg-[#AEDDBB] transition cursor-pointer shrink-0"
                      >
                        Auto
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#4A3C36]">
                      Kategori *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#4A3C36]">
                        Tahun Terbit
                      </label>
                      <input
                        type="number"
                        min={1950}
                        max={2035}
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#4A3C36]">
                        Halaman
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={2000}
                        value={pages}
                        onChange={(e) => setPages(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#4A3C36]">
                        Jumlah Copy
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={totalCopies}
                        onChange={(e) => setTotalCopies(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36]"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#4A3C36]">
                    Sinopsis Buku *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={synopsis}
                    onChange={(e) => setSynopsis(e.target.value)}
                    placeholder="Ringkasan isi buku untuk ditampilkan di katalog dan halaman PDF..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
                  />
                </div>

                {/* Cover Photo Upload & Editorial Fallback */}
                <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#4A3C36]">
                      <ImagePlus className="w-4 h-4 text-[#6B5850]" />
                      Foto Sampul Buku (Opsional)
                    </span>
                    {coverImage && (
                      <button
                        type="button"
                        onClick={() => setCoverImage("")}
                        className="text-xs font-bold text-[#A64438] hover:underline cursor-pointer"
                      >
                        Hapus Foto Sampul
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#D7E6DC] text-xs font-bold text-[#6B5850] hover:bg-[#EDF6EF] transition cursor-pointer">
                      <ImagePlus className="w-4 h-4" />
                      {uploadingCover ? "Mengunggah..." : "Upload Foto Sampul"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </label>

                    <input
                      type="text"
                      value={coverImage.startsWith("idb:") ? "" : coverImage}
                      onChange={(e) => setCoverImage(e.target.value)}
                      placeholder="Atau tempel URL gambar sampul..."
                      className="px-3 py-2 rounded-xl bg-white border border-[#D7E6DC] text-xs text-[#4A3C36]"
                    />
                  </div>
                  <p className="text-[11px] text-[#88766E]">
                    {coverImage
                      ? "Foto sampul kustom aktif. Hapus foto jika ingin kembali ke sampul editorial."
                      : "Kosongkan jika ingin memakai sampul editorial warna & motif di samping."}
                  </p>
                </div>

                {/* Audiobook Option + Audio File Upload */}
                <div className="rounded-2xl bg-[#EDF6EF] border border-[#84BE96] p-4 space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#234730]">
                      <Headphones className="w-4 h-4" />
                      Sertakan Versi Audiobook
                    </span>
                    <input
                      type="checkbox"
                      checked={hasAudiobook}
                      onChange={(e) => setHasAudiobook(e.target.checked)}
                      className="w-4 h-4 accent-[#6B5850]"
                    />
                  </label>

                  {hasAudiobook && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={narrator}
                          onChange={(e) => setNarrator(e.target.value)}
                          placeholder="Nama Narator (default: pengarang)"
                          className="px-3 py-2 rounded-xl bg-white border border-[#D7E6DC] text-xs text-[#4A3C36]"
                        />
                        <input
                          type="text"
                          value={durationLabel}
                          onChange={(e) => setDurationLabel(e.target.value)}
                          placeholder="Durasi (mis. 3 j 30 m)"
                          className="px-3 py-2 rounded-xl bg-white border border-[#D7E6DC] text-xs text-[#4A3C36]"
                        />
                      </div>

                      {/* Real Audio File Upload */}
                      <div className="rounded-xl bg-white border border-[#D7E6DC] p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold hover:brightness-95 transition cursor-pointer">
                            <Music2 className="w-4 h-4" />
                            {uploadingAudio
                              ? "Menyimpan Audio..."
                              : audioSrc
                              ? "Ganti File Audio"
                              : "Upload File Audio (.mp3 / .wav / .ogg)"}
                            <input
                              type="file"
                              accept="audio/*"
                              onChange={handleAudioUpload}
                              className="hidden"
                            />
                          </label>

                          {audioSrc && (
                            <button
                              type="button"
                              onClick={() => {
                                setAudioSrc("");
                                setAudioFileName("");
                                setAudioDurationSec(undefined);
                              }}
                              className="text-xs font-bold text-[#A64438] hover:underline cursor-pointer"
                            >
                              Hapus File Audio
                            </button>
                          )}
                        </div>

                        {audioFileName && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold text-[#234730]">
                              File terpilih: <strong>{audioFileName}</strong>
                            </p>
                            {resolvedAudioPreview && (
                              <audio
                                controls
                                src={resolvedAudioPreview}
                                className="w-full h-9"
                              />
                            )}
                          </div>
                        )}
                      </div>

                      <textarea
                        rows={2}
                        value={audioScript}
                        onChange={(e) => setAudioScript(e.target.value)}
                        placeholder="Naskah narasi Bab 1 opsional (ditampilkan sebagai teks narasi di pemutar Audiobook)"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#D7E6DC] text-xs text-[#4A3C36]"
                      />
                    </div>
                  )}
                </div>

                {/* Cover customization */}
                <div className="flex flex-wrap items-center gap-4">
                  <div className="space-y-1">
                    <span className="block text-xs font-bold text-[#4A3C36]">
                      Warna Sampul
                    </span>
                    <div className="flex items-center gap-2">
                      {PRESET_COVERS.map((c) => (
                        <button
                          key={c.bg}
                          type="button"
                          onClick={() => setCoverBg(c.bg)}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            coverBg === c.bg
                              ? "border-[#234730] scale-110"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: c.bg }}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-xs font-bold text-[#4A3C36]">
                      Motif Sampul
                    </span>
                    <select
                      value={coverPattern}
                      onChange={(e) =>
                        setCoverPattern(e.target.value as CoverPattern)
                      }
                      className="px-3 py-1.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs text-[#4A3C36]"
                    >
                      {PATTERNS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-xs font-bold text-[#4A3C36]">
                      Bahasa
                    </span>
                    <input
                      type="text"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-32 px-3 py-1.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs text-[#4A3C36]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer"
                  >
                    <BookPlus className="w-4 h-4 text-[#AEDDBB]" />
                    {editBook ? "Simpan Perubahan" : "Simpan & Terbitkan Buku"}
                  </button>
                  {editBook && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-5 py-3 rounded-xl border border-[#D7E6DC] text-sm font-bold text-[#6B5850] hover:bg-[#EDF6EF] cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>

              {/* Live Cover Preview */}
              <div className="lg:col-span-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#88766E]">
                  Pratinjau Sampul
                </p>
                <div className="max-w-xs mx-auto lg:mx-0">
                  <BookCover book={previewBook} size="lg" />
                </div>
              </div>
            </div>
          </div>

          {/* Existing Catalog Table */}
          <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-4 overflow-x-auto">
            <h2 className="font-display text-xl font-bold text-[#4A3C36]">
              Daftar Semua Koleksi ({books.length})
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D7E6DC] text-[#88766E]">
                  <th className="py-2.5 pr-4">Judul & Pengarang</th>
                  <th className="py-2.5 pr-4">EISBN</th>
                  <th className="py-2.5 pr-4">Eksemplar</th>
                  <th className="py-2.5 pr-4">Format</th>
                  <th className="py-2.5 pr-4">Rating</th>
                  <th className="py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7E6DC]/60">
                {books.map((book) => {
                  const av = getBookAvailability(book.id);
                  const rt = getBookRatingStats(book.id);
                  return (
                    <tr key={book.id}>
                      <td className="py-3 pr-4">
                        <Link
                          href={`/buku/${book.id}`}
                          className="font-bold text-[#4A3C36] hover:underline block"
                        >
                          {book.title}
                        </Link>
                        <span className="text-[11px] text-[#88766E]">
                          {book.author} • {book.year}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono-code text-[#6B5850]">
                        {book.eisbn}
                      </td>
                      <td className="py-3 pr-4 font-mono-code">
                        {av.availableCopies}/{av.totalCopies} tersedia
                        {av.queueCount > 0 ? ` (${av.queueCount} antre)` : ""}
                      </td>
                      <td className="py-3 pr-4">
                        {book.hasAudiobook ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#AEDDBB] text-[#234730] font-bold text-[11px]">
                            <Headphones className="w-3 h-3" />
                            {book.audiobook?.audioSrc ? "Audio Upload" : "PDF + Audio"}
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F7FBF8] border border-[#D7E6DC] text-[#6B5850] font-semibold text-[11px]">
                            PDF Saja
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-semibold">
                        ★ {rt.count > 0 ? rt.average.toFixed(1) : "0.0"} ({rt.count})
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin?tab=buku&edit=${book.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EDF6EF] border border-[#D7E6DC] text-[#234730] font-bold hover:bg-[#AEDDBB] transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => deleteBook(book.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FBECE9] text-[#A64438] font-bold hover:opacity-90 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: USERS & QUEUES DATA */}
      {tab === "pengguna" && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-4 overflow-x-auto">
            <h2 className="font-display text-xl font-bold text-[#4A3C36]">
              Pengguna Terdaftar ({state.users.length})
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D7E6DC] text-[#88766E]">
                  <th className="py-2.5 pr-4">Nama</th>
                  <th className="py-2.5 pr-4">Username & Email</th>
                  <th className="py-2.5 pr-4">Peran</th>
                  <th className="py-2.5 pr-4">Pinjaman Aktif</th>
                  <th className="py-2.5 pr-4">Antrean</th>
                  <th className="py-2.5">Ulasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7E6DC]/60">
                {state.users.map((u) => {
                  const activeL = state.loans.filter(
                    (l) => l.userId === u.id && l.status === "active"
                  ).length;
                  const queuedC = state.queues.filter((q) => q.userId === u.id).length;
                  const reviewC = state.reviews.filter((r) => r.userId === u.id).length;
                  return (
                    <tr key={u.id}>
                      <td className="py-3 pr-4 font-bold text-[#4A3C36]">
                        {u.name}
                      </td>
                      <td className="py-3 pr-4 text-[#6B5850]">
                        @{u.username} • {u.email}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            u.role === "admin"
                              ? "bg-[#6B5850] text-[#AEDDBB]"
                              : "bg-[#AEDDBB] text-[#234730]"
                          }`}
                        >
                          {u.role === "admin" ? "Admin" : "Pembaca"}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono-code">{activeL}</td>
                      <td className="py-3 pr-4 font-mono-code">{queuedC}</td>
                      <td className="py-3 font-mono-code">{reviewC}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-4 overflow-x-auto">
            <h2 className="font-display text-xl font-bold text-[#4A3C36]">
              Antrean Aktif Semua Buku ({state.queues.length})
            </h2>
            {state.queues.length === 0 ? (
              <p className="text-xs text-[#88766E]">Tidak ada antrean aktif.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D7E6DC] text-[#88766E]">
                    <th className="py-2.5 pr-4">Pembaca</th>
                    <th className="py-2.5 pr-4">Judul Buku</th>
                    <th className="py-2.5">Tanggal Masuk Antre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D7E6DC]/60">
                  {state.queues.map((q) => {
                    const b = getBookById(q.bookId);
                    return (
                      <tr key={q.id}>
                        <td className="py-2.5 pr-4 font-bold text-[#4A3C36]">
                          {getUserName(q.userId)}
                        </td>
                        <td className="py-2.5 pr-4 text-[#6B5850]">
                          {b ? b.title : q.bookId}
                        </td>
                        <td className="py-2.5 text-[#88766E]">
                          {formatShortDate(q.joinedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminContent() {
  const searchParams = useSearchParams();
  const { getBookById } = useLibrary();

  const tabParam = searchParams.get("tab") as AdminTab | null;
  const editId = searchParams.get("edit") || "";
  const editBook = editId ? getBookById(editId) : undefined;
  const initialTab: AdminTab =
    editBook || tabParam === "buku"
      ? "buku"
      : tabParam === "pengguna"
      ? "pengguna"
      : "ringkasan";

  return (
    <AdminInner
      key={`${initialTab}-${editBook?.id ?? "new"}`}
      initialTab={initialTab}
      editBook={editBook}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat Panel Admin...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
