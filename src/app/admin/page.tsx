"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  BookPlus,
  Clock,
  Headphones,
  Layers,
  Lock,
  MessageSquare,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { useLibrary } from "@/context/LibraryContext";
import { formatShortDate } from "@/lib/format";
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

export default function AdminPage() {
  const {
    hydrated,
    isAdmin,
    state,
    books,
    addBook,
    deleteBook,
    getBookAvailability,
    getBookRatingStats,
    getBookById,
    getUserName,
  } = useLibrary();

  const [tab, setTab] = useState<AdminTab>("ringkasan");

  // Add Book Form State
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [year, setYear] = useState(2026);
  const [eisbn, setEisbn] = useState("");
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [pages, setPages] = useState(220);
  const [language, setLanguage] = useState("Indonesia");
  const [totalCopies, setTotalCopies] = useState(3);
  const [synopsis, setSynopsis] = useState("");
  const [hasAudiobook, setHasAudiobook] = useState(true);
  const [narrator, setNarrator] = useState("");
  const [durationLabel, setDurationLabel] = useState("3 j 30 m");
  const [audioScript, setAudioScript] = useState("");
  const [coverBg, setCoverBg] = useState("#6B5850");
  const [coverPattern, setCoverPattern] = useState<CoverPattern>("arch");
  const [formError, setFormError] = useState<string | null>(null);
  const [createdBookId, setCreatedBookId] = useState<string | null>(null);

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
    id: "preview-book",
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
    pdfUrl: "generated",
    featured: true,
    hasAudiobook,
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
              Masuk dengan akun Admin untuk menambah koleksi buku, mengatur
              versi Audiobook, dan melihat statistik peminjaman serta pengguna.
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

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreatedBookId(null);

    const res = addBook({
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
      coverBg,
      coverPattern,
    });

    if (!res.ok) {
      setFormError(res.message);
      return;
    }

    setCreatedBookId(res.book?.id || null);
    setTitle("");
    setSubtitle("");
    setAuthor("");
    setPublisher("");
    setEisbn("");
    setSynopsis("");
    setNarrator("");
    setAudioScript("");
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

      {/* TAB 1: ANALYTICS OVERVIEW */}
      {tab === "ringkasan" && (
        <div className="space-y-6">
          {/* KPI Cards */}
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

            <div className="rounded-2xl bg-[#EDF6EF] border border-[#84BE96] p-5 space-y-1">
              <p className="text-xs font-bold text-[#234730] flex items-center gap-1.5">
                <Headphones className="w-4 h-4" />
                Versi Audiobook
              </p>
              <p className="font-display text-3xl font-bold text-[#234730]">
                {stats.audiobookCount}
              </p>
              <p className="text-[11px] text-[#234730]/80">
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

          {/* Demand & Category Breakdown */}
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

          {/* Active Borrowers Snapshot */}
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
                  <th className="py-2.5">Batas 7 Hari</th>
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
                      <td className="py-2.5 font-mono-code text-[#234730]">
                        {formatShortDate(loan.expiresAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ADD & MANAGE BOOKS */}
      {tab === "buku" && (
        <div className="space-y-8">
          <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form onSubmit={handleAddBook} className="lg:col-span-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#4A3C36]">
                    Tambah Koleksi Buku Baru
                  </h2>
                  <span className="text-xs font-semibold text-[#234730] bg-[#AEDDBB] px-3 py-1 rounded-full">
                    Otomatis PDF Siap Baca
                  </span>
                </div>

                {formError && (
                  <div className="rounded-xl bg-[#FBECE9] border border-[#E5B5AE] px-4 py-3 text-xs font-semibold text-[#A64438]">
                    {formError}
                  </div>
                )}

                {createdBookId && (
                  <div className="rounded-xl bg-[#AEDDBB]/50 border border-[#84BE96] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#234730]">
                    <span>Buku baru berhasil ditambahkan ke Kicchiev!</span>
                    <Link
                      href={`/buku/${createdBookId}`}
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

                {/* Audiobook Option */}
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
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
                      <textarea
                        rows={2}
                        value={audioScript}
                        onChange={(e) => setAudioScript(e.target.value)}
                        placeholder="Naskah narasi Bab 1 opsional (otomatis memakai sinopsis jika kosong)"
                        className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-[#D7E6DC] text-xs text-[#4A3C36]"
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

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer"
                >
                  <BookPlus className="w-4 h-4 text-[#AEDDBB]" />
                  Simpan & Terbitkan Buku
                </button>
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
                            PDF + Audio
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
                        <button
                          type="button"
                          onClick={() => deleteBook(book.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FBECE9] text-[#A64438] font-bold hover:opacity-90 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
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
