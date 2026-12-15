"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Hash,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Tag,
  ThumbsUp,
  User,
  Users,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { ReviewDetailModal } from "@/components/ReviewDetailModal";
import { StarDisplay, StarInput } from "@/components/StarRating";
import { useLibrary } from "@/context/LibraryContext";
import { SEED_BASE_TIME } from "@/data/seed";
import {
  RATING_META,
  formatRemainingTime,
  formatShortDate,
  getInitials,
} from "@/lib/format";
import { getBookById } from "@/lib/library-engine";
import type { RatingValue, Review } from "@/types/library";

function BookReviewForm({
  bookId,
  userName,
  existingReview,
  onSubmitReview,
}: {
  bookId: string;
  userName: string;
  existingReview?: Review;
  onSubmitReview: (payload: {
    bookId: string;
    rating: RatingValue;
    title: string;
    comment: string;
  }) => { ok: boolean; message: string };
}) {
  const [ratingInput, setRatingInput] = useState<RatingValue>(
    existingReview?.rating ?? 5
  );
  const [reviewTitle, setReviewTitle] = useState(existingReview?.title ?? "");
  const [reviewComment, setReviewComment] = useState(
    existingReview?.comment ?? ""
  );

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSubmitReview({
      bookId,
      rating: ratingInput,
      title: reviewTitle,
      comment: reviewComment,
    });
    if (res.ok && !existingReview) {
      setReviewTitle("");
      setReviewComment("");
    }
  };

  return (
    <form onSubmit={handleReviewSubmit} className="space-y-4">
      <StarInput value={ratingInput} onChange={setRatingInput} />

      <div className="space-y-3">
        <input
          type="text"
          value={reviewTitle}
          onChange={(e) => setReviewTitle(e.target.value)}
          placeholder={`Judul singkat ulasan (opsional, mis. "${RATING_META[ratingInput].defaultHeadline}")`}
          className="w-full px-4 py-2.5 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] placeholder:text-[#8A6A66] focus:outline-none focus:border-[#694A47]"
        />
        <textarea
          rows={3}
          required
          value={reviewComment}
          onChange={(e) => setReviewComment(e.target.value)}
          placeholder={RATING_META[ratingInput].prompt}
          className="w-full px-4 py-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] placeholder:text-[#8A6A66] focus:outline-none focus:border-[#694A47]"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-[#8A6A66]">
          Mengulas sebagai <strong>{userName}</strong>
        </span>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#694A47] text-[#FFF0DE] text-xs sm:text-sm font-bold hover:bg-[#4A3230] transition cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#D0F8FF]" />
          {existingReview ? "Simpan Perubahan" : "Kirim Ulasan"}
        </button>
      </div>
    </form>
  );
}

function BookDetailContent() {
  const params = useParams<{ id: string }>();
  const bookId = params?.id || "";
  const book = getBookById(bookId);

  const {
    currentUser,
    getBookAvailability,
    getBookRatingStats,
    getUserBookStatus,
    getBookReviews,
    getUserName,
    borrowBook,
    joinQueue,
    cancelQueue,
    returnBook,
    submitReview,
    simulateExpireLoan,
    simulateFreeCopyForQueue,
    runReconcileNow,
  } = useLibrary();

  const [now, setNow] = useState<number>(SEED_BASE_TIME);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [ratingFilter, setRatingFilter] = useState<number>(0);

  // Review form state
  const existingUserReview = useMemo(() => {
    if (!currentUser || !book) return undefined;
    return getBookReviews(book.id).find((r) => r.userId === currentUser.id);
  }, [currentUser, book, getBookReviews]);

  // Tick every second so countdown and 7-day expiry happen live
  useEffect(() => {
    const syncTimer = window.setTimeout(() => setNow(Date.now()), 0);
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(id);
    };
  }, []);

  const userStatusForEffect = book ? getUserBookStatus(book.id) : null;
  useEffect(() => {
    if (
      userStatusForEffect?.kind === "active_loan" &&
      userStatusForEffect.activeLoan &&
      now >= userStatusForEffect.activeLoan.expiresAt
    ) {
      runReconcileNow();
    }
  }, [userStatusForEffect, now, runReconcileNow]);

  if (!book) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#4A3230]">
          Buku Tidak Ditemukan
        </h1>
        <p className="text-sm text-[#8A6A66]">
          Judul yang Anda cari tidak tersedia di katalog Pustaka Kicchiev.
        </p>
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#694A47] text-[#FFF0DE] text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const availability = getBookAvailability(book.id);
  const ratingStats = getBookRatingStats(book.id);
  const userStatus = getUserBookStatus(book.id);
  const allReviews = getBookReviews(book.id);

  const filteredReviews =
    ratingFilter === 0
      ? allReviews
      : allReviews.filter((r) => r.rating === ratingFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#694A47] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </Link>
        <span className="font-mono-code text-xs text-[#8A6A66]">
          EISBN {book.eisbn}
        </span>
      </div>

      {/* MAIN HERO DETAIL CARD */}
      <section className="rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Cover Column */}
          <div className="lg:col-span-4 max-w-xs mx-auto lg:max-w-none w-full space-y-4">
            <BookCover book={book} size="lg" />

            {/* Quick copy summary bar */}
            <div className="rounded-2xl bg-[#FFF0DE] border border-[#E3CBB1] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#4A3230]">Ketersediaan Eksemplar</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-mono-code ${
                    availability.availableCopies > 0
                      ? "bg-[#D0F8FF] text-[#1E5B63]"
                      : "bg-[#FCE8E4] text-[#B84A39]"
                  }`}
                >
                  {availability.availableCopies}/{availability.totalCopies} Tersedia
                </span>
              </div>

              {/* Individual copy slots */}
              <div className="grid grid-cols-1 gap-1.5">
                {Array.from({ length: book.totalCopies }, (_, idx) => {
                  const copyNum = idx + 1;
                  const holder = availability.activeLoans.find(
                    (l) => l.copyNumber === copyNum
                  );
                  return (
                    <div
                      key={copyNum}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] border ${
                        holder
                          ? "bg-[#FFF8EF] border-[#E3CBB1] text-[#694A47]"
                          : "bg-[#D0F8FF]/70 border-[#96C1C5] text-[#1E5B63] font-semibold"
                      }`}
                    >
                      <span className="font-mono-code font-bold">
                        Copy #{copyNum}
                      </span>
                      {holder ? (
                        <span className="truncate ml-2">
                          Dipinjam ({getUserName(holder.userId).split(" ")[0]}) •{" "}
                          {formatRemainingTime(holder.expiresAt, now)}
                        </span>
                      ) : (
                        <span>Siap Dipinjam</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Metadata & Borrow/Queue Action Column */}
          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/katalog?kategori=${encodeURIComponent(book.category)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold"
                >
                  <Tag className="w-3.5 h-3.5" />
                  {book.category}
                </Link>

                <a
                  href="#ulasan"
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF0DE] border border-[#E3CBB1] hover:border-[#694A47]/40 transition"
                >
                  <StarDisplay rating={ratingStats.average} size="xs" showValue />
                  <span className="text-xs font-semibold text-[#694A47]">
                    ({ratingStats.count} ulasan)
                  </span>
                </a>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3230] leading-tight">
                {book.title}
              </h1>
              <p className="text-base sm:text-lg text-[#8A6A66]">{book.subtitle}</p>
            </div>

            {/* Metadata Grid: Pengarang, Penerbit, Tahun Terbit, EISBN, Kategori */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#FFF0DE]/70 border border-[#E3CBB1] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A66] flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  Pengarang
                </p>
                <p className="text-sm font-bold text-[#4A3230] mt-1">
                  {book.author}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF0DE]/70 border border-[#E3CBB1] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A66] flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  Penerbit
                </p>
                <p className="text-sm font-bold text-[#4A3230] mt-1">
                  {book.publisher}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF0DE]/70 border border-[#E3CBB1] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A66] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Tahun Terbit
                </p>
                <p className="text-sm font-bold text-[#4A3230] mt-1">
                  {book.year}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF0DE]/70 border border-[#E3CBB1] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A66] flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5" />
                  EISBN
                </p>
                <p className="font-mono-code text-sm font-bold text-[#4A3230] mt-1">
                  {book.eisbn}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF0DE]/70 border border-[#E3CBB1] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A66] flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" />
                  Kategori
                </p>
                <p className="text-sm font-bold text-[#4A3230] mt-1">
                  {book.category}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF0DE]/70 border border-[#E3CBB1] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A66] flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  Format & Tebal
                </p>
                <p className="text-sm font-bold text-[#4A3230] mt-1">
                  {book.pages} Halaman • PDF ({book.language})
                </p>
              </div>
            </div>

            {/* SMART BORROW / QUEUE / READ PANEL */}
            <div className="rounded-2xl border-2 border-[#694A47]/20 bg-[#FFF0DE] p-5 space-y-4">
              {!currentUser ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#4A3230]">
                      Masuk untuk meminjam atau masuk antrean
                    </p>
                    <p className="text-xs text-[#694A47] mt-0.5">
                      {availability.availableCopies > 0
                        ? `Saat ini tersedia ${availability.availableCopies} dari ${availability.totalCopies} eksemplar (durasi baca 7 hari).`
                        : `Semua ${availability.totalCopies} eksemplar sedang dipinjam. ${availability.queueCount} pembaca sedang mengantre.`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/masuk?next=/buku/${book.id}`}
                      className="px-5 py-2.5 rounded-xl bg-[#694A47] text-[#FFF0DE] text-sm font-bold hover:bg-[#4A3230] transition"
                    >
                      Masuk Akun
                    </Link>
                    <Link
                      href={`/daftar?next=/buku/${book.id}`}
                      className="px-4 py-2.5 rounded-xl border border-[#694A47]/35 text-[#694A47] text-sm font-bold hover:bg-[#F2DEC6] transition"
                    >
                      Daftar
                    </Link>
                  </div>
                </div>
              ) : userStatus.kind === "active_loan" && userStatus.activeLoan ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Di-ACC • Copy #{userStatus.activeLoan.copyNumber} Aktif
                      </span>
                      {userStatus.activeLoan.fromQueue && (
                        <span className="text-[11px] font-semibold text-[#1E5B63] bg-[#D0F8FF]/60 px-2.5 py-0.5 rounded-full">
                          Dipromosikan dari Antrean
                        </span>
                      )}
                    </div>
                    <span className="font-mono-code text-xs font-bold text-[#694A47] bg-[#FFF8EF] px-3 py-1 rounded-full border border-[#E3CBB1]">
                      {formatRemainingTime(userStatus.activeLoan.expiresAt, now)}
                    </span>
                  </div>

                  <p className="text-xs text-[#694A47]">
                    Akses PDF Reader berlaku hingga{" "}
                    <strong>
                      {formatShortDate(userStatus.activeLoan.expiresAt)}
                    </strong>{" "}
                    (maksimal 7 hari dari waktu peminjaman).
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/baca/${book.id}`}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-sm font-bold hover:brightness-95 transition shadow-xs"
                    >
                      <BookOpen className="w-4 h-4" />
                      Baca PDF Sekarang
                    </Link>
                    <button
                      type="button"
                      onClick={() => returnBook(userStatus.activeLoan!.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#694A47] text-[#FFF0DE] text-xs font-bold hover:bg-[#4A3230] transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Kembalikan Lebih Awal
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateExpireLoan(userStatus.activeLoan!.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl border border-[#B84A39]/40 bg-[#FCE8E4] text-[#B84A39] text-xs font-bold hover:opacity-90 transition cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Simulasi 7 Hari Berlalu
                    </button>
                  </div>
                </div>
              ) : userStatus.kind === "queued" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      Anda Dalam Antrean • Posisi #{userStatus.queuePosition}
                    </span>
                    {availability.soonestReturnAt && (
                      <span className="text-xs text-[#8A6A66]">
                        Estimasi copy kembali:{" "}
                        {formatRemainingTime(availability.soonestReturnAt, now)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#694A47] leading-relaxed">
                    Sistem akan langsung meng-ACC dan membuka akses PDF Reader
                    Anda begitu salah satu peminjam selesai atau masa pinjam 7
                    harinya berakhir.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => simulateFreeCopyForQueue(book.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold hover:brightness-95 transition cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Simulasi Copy Tersedia (ACC Sekarang)
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelQueue(book.id)}
                      className="px-4 py-2.5 rounded-xl border border-[#E3CBB1] bg-[#FFF8EF] text-[#694A47] text-xs font-bold hover:bg-[#FCE8E4] hover:text-[#B84A39] transition cursor-pointer"
                    >
                      Batalkan Antrean
                    </button>
                  </div>
                </div>
              ) : availability.availableCopies > 0 ? (
                <div className="space-y-3">
                  {userStatus.kind === "expired_loan" && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FCE8E4] text-[#B84A39] text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Masa pinjam 7 hari Anda sebelumnya telah berakhir. Pinjam
                      kembali untuk membuka PDF Reader.
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-[#4A3230]">
                        {availability.availableCopies} dari{" "}
                        {availability.totalCopies} Eksemplar Tersedia
                      </p>
                      <p className="text-xs text-[#694A47] mt-0.5">
                        Pinjam langsung tanpa antre. Akses PDF aktif 7 hari
                        otomatis.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => borrowBook(book.id)}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#694A47] text-[#FFF0DE] text-sm font-bold hover:bg-[#4A3230] transition cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-4 h-4 text-[#D0F8FF]" />
                      Pinjam Buku (7 Hari)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {userStatus.kind === "expired_loan" && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FCE8E4] text-[#B84A39] text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Masa pinjam 7 hari Anda sebelumnya telah berakhir dan copy
                      sudah diambil pembaca lain.
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-[#B84A39]">
                        Semua Eksemplar Sedang Dibaca (0/{availability.totalCopies})
                      </p>
                      <p className="text-xs text-[#694A47] mt-0.5">
                        Saat ini ada <strong>{availability.queueCount} orang</strong>{" "}
                        dalam antrean.{" "}
                        {availability.soonestReturnAt &&
                          `Copy tercepat kembali ${formatRemainingTime(
                            availability.soonestReturnAt,
                            now
                          )}.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => joinQueue(book.id)}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-sm font-bold hover:brightness-95 transition cursor-pointer shrink-0"
                    >
                      <Clock className="w-4 h-4" />
                      Masuk Antrean (#{availability.queueCount + 1})
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sinopsis + Daftar Isi + Queue List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2.5">
                <h2 className="font-display text-xl font-bold text-[#4A3230]">
                  Sinopsis Koleksi
                </h2>
                <p className="text-sm text-[#4A3230] leading-relaxed">
                  {book.synopsis}
                </p>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-[#4A3230]">
                  Daftar Bab PDF
                </h2>
                <ul className="space-y-2">
                  {book.chapters.map((ch, idx) => (
                    <li
                      key={ch.title}
                      className="flex items-center gap-2.5 text-xs sm:text-sm text-[#694A47] bg-[#FFF0DE]/60 border border-[#E3CBB1] px-3.5 py-2 rounded-xl"
                    >
                      <span className="font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#D0F8FF] text-[#1E5B63]">
                        Hal. {4 + idx}
                      </span>
                      <span className="font-medium truncate">{ch.title}</span>
                    </li>
                  ))}
                </ul>

                {availability.queueEntries.length > 0 && (
                  <div className="pt-2">
                    <p className="text-xs font-bold text-[#4A3230] flex items-center gap-1.5 mb-2">
                      <Users className="w-3.5 h-3.5" />
                      Daftar Antrean Saat Ini ({availability.queueEntries.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {availability.queueEntries.map((q, idx) => (
                        <span
                          key={q.id}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            currentUser?.id === q.userId
                              ? "bg-[#D0F8FF] border-[#96C1C5] text-[#1E5B63]"
                              : "bg-[#FFF0DE] border-[#E3CBB1] text-[#694A47]"
                          }`}
                        >
                          #{idx + 1} {getUserName(q.userId)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RATING & ULASAN SECTION */}
      <section id="ulasan" className="scroll-mt-24 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Rating Summary & Distribution Filter */}
          <div className="lg:col-span-4 rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-6 space-y-5">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold mb-2">
                Rating & Ulasan Pembaca
              </span>
              <div className="flex items-end gap-3">
                <span className="font-display text-5xl font-bold text-[#4A3230]">
                  {ratingStats.count > 0 ? ratingStats.average.toFixed(1) : "0.0"}
                </span>
                <div className="pb-1 space-y-1">
                  <StarDisplay rating={ratingStats.average} size="md" />
                  <p className="text-xs text-[#8A6A66]">
                    Berdasarkan {ratingStats.count} ulasan
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {([5, 4, 3, 2, 1] as RatingValue[]).map((star) => {
                const count = ratingStats.distribution[star] || 0;
                const pct =
                  ratingStats.count > 0
                    ? Math.round((count / ratingStats.count) * 100)
                    : 0;
                const active = ratingFilter === star;

                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() =>
                      setRatingFilter((prev) => (prev === star ? 0 : star))
                    }
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs transition cursor-pointer ${
                      active
                        ? "bg-[#D0F8FF] text-[#1E5B63] font-bold"
                        : "hover:bg-[#FFF0DE] text-[#694A47]"
                    }`}
                  >
                    <span className="w-8 text-left font-bold">{star}★</span>
                    <div className="flex-1 h-2.5 rounded-full bg-[#F2DEC6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D98A2B]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono-code">{count}</span>
                  </button>
                );
              })}
              {ratingFilter !== 0 && (
                <button
                  type="button"
                  onClick={() => setRatingFilter(0)}
                  className="w-full py-1.5 text-xs font-bold text-[#694A47] hover:underline cursor-pointer"
                >
                  Tampilkan semua bintang
                </button>
              )}
            </div>
          </div>

          {/* Review Form + Clickable Reviews List */}
          <div className="lg:col-span-8 space-y-6">
            {/* Write / Edit Review Form */}
            <div className="rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#4A3230]">
                  {existingUserReview
                    ? "Perbarui Rating & Ulasan Anda"
                    : "Beri Rating & Komentar Anda"}
                </h2>
                <span className="text-xs text-[#8A6A66]">
                  Semua anggota dapat memberi ulasan
                </span>
              </div>

              {!currentUser ? (
                <div className="rounded-2xl bg-[#FFF0DE] border border-[#E3CBB1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#694A47]">
                    Masuk ke akun Anda untuk memberi bintang dan menuliskan
                    komentar pada buku ini.
                  </p>
                  <Link
                    href={`/masuk?next=/buku/${book.id}#ulasan`}
                    className="shrink-0 px-4 py-2 rounded-xl bg-[#694A47] text-[#FFF0DE] text-xs font-bold text-center"
                  >
                    Masuk untuk Mengulas
                  </Link>
                </div>
              ) : (
                <BookReviewForm
                  key={`${book.id}-${currentUser.id}-${existingUserReview?.id ?? "new"}`}
                  bookId={book.id}
                  userName={currentUser.name}
                  existingReview={existingUserReview}
                  onSubmitReview={submitReview}
                />
              )}
            </div>

            {/* Clickable Reviews List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#4A3230]">
                  Ulasan Pembaca ({filteredReviews.length})
                </h3>
                <span className="text-xs font-semibold text-[#1E5B63] bg-[#D0F8FF] px-3 py-1 rounded-full border border-[#96C1C5]">
                  Pencet ulasan untuk membuka detail lengkap
                </span>
              </div>

              {filteredReviews.length === 0 ? (
                <div className="rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1] p-8 text-center text-sm text-[#8A6A66]">
                  Belum ada ulasan untuk filter ini.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReviews.map((review) => (
                    <button
                      key={review.id}
                      type="button"
                      onClick={() => setSelectedReview(review)}
                      className="w-full text-left rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1] p-5 hover:border-[#694A47] hover:shadow-md transition cursor-pointer group"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#694A47] text-[#D0F8FF] text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(review.userName)}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-[#4A3230]">
                                {review.userName}
                              </span>
                              {review.verifiedBorrower && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D0F8FF] text-[#1E5B63] text-[10px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Pernah Meminjam
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#8A6A66]">
                              {formatShortDate(review.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F2DEC6] text-[#694A47] text-[11px] font-bold">
                            {review.ratingLabel}
                          </span>
                          <StarDisplay rating={review.rating} size="xs" showValue />
                        </div>
                      </div>

                      <h4 className="font-display font-bold text-base text-[#4A3230] mt-3 group-hover:text-[#694A47]">
                        “{review.title}”
                      </h4>
                      <p className="text-sm text-[#694A47] mt-1 line-clamp-2 leading-relaxed">
                        {review.comment}
                      </p>

                      <div className="mt-3 pt-2.5 border-t border-[#E3CBB1]/70 flex items-center justify-between text-xs text-[#8A6A66]">
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3.5 h-3.5" />
                          {review.helpfulUserIds.length} merasa terbantu
                        </span>
                        <span className="font-bold text-[#1E5B63] group-hover:underline">
                          Lihat detail ulasan →
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <ReviewDetailModal
        review={selectedReview}
        onClose={() => setSelectedReview(null)}
      />
    </div>
  );
}

export default function BookDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#8A6A66]">
          Memuat detail buku...
        </div>
      }
    >
      <BookDetailContent />
    </Suspense>
  );
}
