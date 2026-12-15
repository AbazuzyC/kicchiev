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
  Headphones,
  MessageSquare,
  Pencil,
  RotateCcw,
  ShieldCheck,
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
          className="w-full px-4 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] placeholder:text-[#88766E] focus:outline-none focus:border-[#6B5850]"
        />
        <textarea
          rows={3}
          required
          value={reviewComment}
          onChange={(e) => setReviewComment(e.target.value)}
          placeholder={RATING_META[ratingInput].prompt}
          className="w-full px-4 py-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] placeholder:text-[#88766E] focus:outline-none focus:border-[#6B5850]"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-[#88766E]">
          Mengulas sebagai <strong>{userName}</strong>
        </span>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs sm:text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#AEDDBB]" />
          {existingReview ? "Simpan Perubahan" : "Kirim Ulasan"}
        </button>
      </div>
    </form>
  );
}

function BookDetailContent() {
  const params = useParams<{ id: string }>();
  const bookId = params?.id || "";

  const {
    currentUser,
    isAdmin,
    getBookById,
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

  const book = getBookById(bookId);
  const [now, setNow] = useState<number>(SEED_BASE_TIME);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [ratingFilter, setRatingFilter] = useState<number>(0);

  const existingUserReview = useMemo(() => {
    if (!currentUser || !book) return undefined;
    return getBookReviews(book.id).find((r) => r.userId === currentUser.id);
  }, [currentUser, book, getBookReviews]);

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

  const userStatusForEffect = useMemo(
    () => (book ? getUserBookStatus(book.id) : null),
    [book, getUserBookStatus]
  );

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
        <h1 className="font-display text-3xl font-bold text-[#4A3C36]">
          Buku Tidak Ditemukan
        </h1>
        <p className="text-sm text-[#88766E]">
          Judul yang Anda cari tidak tersedia di katalog Kicchiev.
        </p>
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-sm font-semibold"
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
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#6B5850] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </Link>
        <span className="font-mono-code text-xs text-[#88766E]">
          EISBN {book.eisbn}
        </span>
      </div>

      {/* MAIN DETAIL CARD */}
      <section className="rounded-3xl bg-white border border-[#D7E6DC] p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Cover & Copy Slots */}
          <div className="lg:col-span-4 max-w-xs mx-auto lg:max-w-none w-full space-y-4">
            <BookCover book={book} size="lg" />

            <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#4A3C36]">Eksemplar Digital</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-mono-code ${
                    availability.availableCopies > 0
                      ? "bg-[#AEDDBB] text-[#234730]"
                      : "bg-[#FBECE9] text-[#A64438]"
                  }`}
                >
                  {availability.availableCopies}/{availability.totalCopies} Tersedia
                </span>
              </div>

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
                          ? "bg-white border-[#D7E6DC] text-[#6B5850]"
                          : "bg-[#AEDDBB]/55 border-[#84BE96] text-[#234730] font-semibold"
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

          {/* Right Metadata & Actions */}
          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/katalog?kategori=${encodeURIComponent(book.category)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDF6EF] border border-[#D7E6DC] text-[#234730] text-xs font-bold"
                >
                  <Tag className="w-3.5 h-3.5" />
                  {book.category}
                </Link>

                {book.hasAudiobook ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
                    <Headphones className="w-3.5 h-3.5" />
                    PDF + Audiobook ({book.audiobook?.durationLabel})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7FBF8] border border-[#D7E6DC] text-[#6B5850] text-xs font-semibold">
                    <FileText className="w-3.5 h-3.5" />
                    PDF Saja
                  </span>
                )}

                <a
                  href="#ulasan"
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7FBF8] border border-[#D7E6DC] hover:border-[#6B5850]/40 transition"
                >
                  <StarDisplay rating={ratingStats.average} size="xs" showValue />
                  <span className="text-xs font-semibold text-[#6B5850]">
                    ({ratingStats.count} ulasan)
                  </span>
                </a>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3C36] leading-tight">
                {book.title}
              </h1>
              <p className="text-base sm:text-lg text-[#88766E]">{book.subtitle}</p>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#88766E] flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  Pengarang
                </p>
                <p className="text-sm font-bold text-[#4A3C36] mt-1">
                  {book.author}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#88766E] flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  Penerbit
                </p>
                <p className="text-sm font-bold text-[#4A3C36] mt-1">
                  {book.publisher}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#88766E] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Tahun Terbit
                </p>
                <p className="text-sm font-bold text-[#4A3C36] mt-1">
                  {book.year}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#88766E] flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5" />
                  EISBN
                </p>
                <p className="font-mono-code text-sm font-bold text-[#4A3C36] mt-1">
                  {book.eisbn}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#88766E] flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" />
                  Kategori
                </p>
                <p className="text-sm font-bold text-[#4A3C36] mt-1">
                  {book.category}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#88766E] flex items-center gap-1">
                  <Headphones className="w-3.5 h-3.5" />
                  Versi Audiobook
                </p>
                <p className="text-sm font-bold text-[#4A3C36] mt-1">
                  {book.hasAudiobook && book.audiobook
                    ? `Tersedia • ${book.audiobook.narrator}`
                    : "Tidak tersedia (PDF saja)"}
                </p>
              </div>
            </div>

            {/* SMART BORROW / QUEUE / READ & AUDIOBOOK PANEL */}
            <div className="rounded-2xl border-2 border-[#D7E6DC] bg-[#EDF6EF]/60 p-5 space-y-4">
              {isAdmin ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6B5850] text-[#AEDDBB] text-[11px] font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Mode Admin
                    </span>
                    <p className="font-bold text-[#4A3C36]">
                      Akun Admin tidak dapat meminjam atau mengantre buku
                    </p>
                    <p className="text-xs text-[#6B5850]">
                      Anda dapat memperbarui detail, foto sampul, jumlah copy,
                      atau file Audiobook buku ini.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/admin?tab=buku&edit=${book.id}`}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
                    >
                      <Pencil className="w-4 h-4 text-[#AEDDBB]" />
                      Edit Buku Ini
                    </Link>
                    <Link
                      href="/admin"
                      className="px-4 py-2.5 rounded-xl border border-[#D7E6DC] bg-white text-[#6B5850] text-sm font-bold hover:bg-[#EDF6EF] transition"
                    >
                      Dashboard
                    </Link>
                  </div>
                </div>
              ) : !currentUser ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#4A3C36]">
                      Masuk untuk meminjam atau masuk antrean
                    </p>
                    <p className="text-xs text-[#6B5850] mt-0.5">
                      {availability.availableCopies > 0
                        ? `Tersedia ${availability.availableCopies} dari ${availability.totalCopies} eksemplar (7 hari).`
                        : `Semua ${availability.totalCopies} eksemplar dipinjam. ${availability.queueCount} dalam antrean.`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/masuk?next=/buku/${book.id}`}
                      className="px-5 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
                    >
                      Masuk Akun
                    </Link>
                    <Link
                      href={`/daftar?next=/buku/${book.id}`}
                      className="px-4 py-2.5 rounded-xl border border-[#D7E6DC] bg-white text-[#6B5850] text-sm font-bold hover:bg-[#EDF6EF] transition"
                    >
                      Daftar
                    </Link>
                  </div>
                </div>
              ) : userStatus.kind === "active_loan" && userStatus.activeLoan ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Di-ACC • Copy #{userStatus.activeLoan.copyNumber} Aktif
                      </span>
                      {userStatus.activeLoan.fromQueue && (
                        <span className="text-[11px] font-semibold text-[#234730] bg-white px-2.5 py-0.5 rounded-full border border-[#D7E6DC]">
                          Dari Antrean
                        </span>
                      )}
                    </div>
                    <span className="font-mono-code text-xs font-bold text-[#6B5850] bg-white px-3 py-1 rounded-full border border-[#D7E6DC]">
                      {formatRemainingTime(userStatus.activeLoan.expiresAt, now)}
                    </span>
                  </div>

                  <p className="text-xs text-[#6B5850]">
                    Akses berlaku hingga{" "}
                    <strong>
                      {formatShortDate(userStatus.activeLoan.expiresAt)}
                    </strong>{" "}
                    (maksimal 7 hari).
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/baca/${book.id}`}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition shadow-xs"
                    >
                      <BookOpen className="w-4 h-4 text-[#AEDDBB]" />
                      Baca PDF
                    </Link>

                    {book.hasAudiobook && (
                      <Link
                        href={`/baca/${book.id}?mode=audio`}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-sm font-bold hover:brightness-95 transition shadow-xs"
                      >
                        <Headphones className="w-4 h-4" />
                        Dengar Audiobook
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => returnBook(userStatus.activeLoan!.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white border border-[#D7E6DC] text-[#6B5850] text-xs font-bold hover:bg-[#F7FBF8] transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Kembalikan
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateExpireLoan(userStatus.activeLoan!.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl border border-[#E5B5AE] bg-[#FBECE9] text-[#A64438] text-xs font-bold hover:opacity-90 transition cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Simulasi 7 Hari Berlalu
                    </button>
                  </div>
                </div>
              ) : userStatus.kind === "queued" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      Anda Dalam Antrean • Posisi #{userStatus.queuePosition}
                    </span>
                    {availability.soonestReturnAt && (
                      <span className="text-xs text-[#88766E]">
                        Estimasi copy kembali:{" "}
                        {formatRemainingTime(availability.soonestReturnAt, now)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6B5850] leading-relaxed">
                    Akses PDF{book.hasAudiobook ? " & Audiobook" : ""} otomatis
                    terbuka begitu Anda di-ACC.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => simulateFreeCopyForQueue(book.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold hover:brightness-95 transition cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Simulasi Copy Tersedia (ACC Sekarang)
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelQueue(book.id)}
                      className="px-4 py-2.5 rounded-xl border border-[#D7E6DC] bg-white text-[#6B5850] text-xs font-bold hover:bg-[#FBECE9] hover:text-[#A64438] transition cursor-pointer"
                    >
                      Batalkan Antrean
                    </button>
                  </div>
                </div>
              ) : availability.availableCopies > 0 ? (
                <div className="space-y-3">
                  {userStatus.kind === "expired_loan" && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FBECE9] text-[#A64438] text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Masa pinjam 7 hari sebelumnya telah berakhir. Pinjam
                      kembali untuk membuka akses.
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-[#4A3C36]">
                        {availability.availableCopies} dari{" "}
                        {availability.totalCopies} Eksemplar Tersedia
                      </p>
                      <p className="text-xs text-[#6B5850] mt-0.5">
                        Pinjam untuk membuka PDF Reader
                        {book.hasAudiobook ? " & Audiobook" : ""} selama 7 hari.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => borrowBook(book.id)}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-4 h-4 text-[#AEDDBB]" />
                      Pinjam Buku (7 Hari)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {userStatus.kind === "expired_loan" && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FBECE9] text-[#A64438] text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Masa pinjam 7 hari sebelumnya telah berakhir dan copy
                      sudah diambil pembaca lain.
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-[#A64438]">
                        Semua Eksemplar Sedang Dibaca (0/{availability.totalCopies})
                      </p>
                      <p className="text-xs text-[#6B5850] mt-0.5">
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
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-sm font-bold hover:brightness-95 transition cursor-pointer shrink-0"
                    >
                      <Clock className="w-4 h-4" />
                      Masuk Antrean (#{availability.queueCount + 1})
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sinopsis & Chapters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2.5">
                <h2 className="font-display text-xl font-bold text-[#4A3C36]">
                  Sinopsis
                </h2>
                <p className="text-sm text-[#4A3C36] leading-relaxed">
                  {book.synopsis}
                </p>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-[#4A3C36]">
                  Daftar Bab
                </h2>
                <ul className="space-y-2">
                  {book.chapters.map((ch, idx) => (
                    <li
                      key={ch.title}
                      className="flex items-center gap-2.5 text-xs sm:text-sm text-[#6B5850] bg-[#F7FBF8] border border-[#D7E6DC] px-3.5 py-2 rounded-xl"
                    >
                      <span className="font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#AEDDBB] text-[#234730]">
                        Bab {idx + 1}
                      </span>
                      <span className="font-medium truncate">{ch.title}</span>
                    </li>
                  ))}
                </ul>

                {availability.queueEntries.length > 0 && (
                  <div className="pt-2">
                    <p className="text-xs font-bold text-[#4A3C36] flex items-center gap-1.5 mb-2">
                      <Users className="w-3.5 h-3.5" />
                      Antrean ({availability.queueEntries.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {availability.queueEntries.map((q, idx) => (
                        <span
                          key={q.id}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            currentUser?.id === q.userId
                              ? "bg-[#AEDDBB] border-[#84BE96] text-[#234730]"
                              : "bg-[#F7FBF8] border-[#D7E6DC] text-[#6B5850]"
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

      {/* RATING & ULASAN */}
      <section id="ulasan" className="scroll-mt-24 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-5">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold mb-2">
                Rating & Ulasan
              </span>
              <div className="flex items-end gap-3">
                <span className="font-display text-5xl font-bold text-[#4A3C36]">
                  {ratingStats.count > 0 ? ratingStats.average.toFixed(1) : "0.0"}
                </span>
                <div className="pb-1 space-y-1">
                  <StarDisplay rating={ratingStats.average} size="md" />
                  <p className="text-xs text-[#88766E]">
                    {ratingStats.count} ulasan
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
                        ? "bg-[#AEDDBB] text-[#234730] font-bold"
                        : "hover:bg-[#EDF6EF] text-[#6B5850]"
                    }`}
                  >
                    <span className="w-8 text-left font-bold">{star}★</span>
                    <div className="flex-1 h-2.5 rounded-full bg-[#EDF6EF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C98A2E]"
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
                  className="w-full py-1.5 text-xs font-bold text-[#6B5850] hover:underline cursor-pointer"
                >
                  Tampilkan semua bintang
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#4A3C36]">
                  {existingUserReview
                    ? "Perbarui Rating & Ulasan Anda"
                    : "Beri Rating & Komentar"}
                </h2>
                <span className="text-xs text-[#88766E]">
                  Terbuka untuk semua anggota
                </span>
              </div>

              {isAdmin ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6B5850] text-[#AEDDBB] text-[11px] font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Mode Admin
                    </span>
                    <p className="font-bold text-[#4A3C36]">
                      Akun Admin tidak dapat meminjam atau mengantre buku
                    </p>
                    <p className="text-xs text-[#6B5850]">
                      Anda dapat memperbarui detail, foto sampul, jumlah copy,
                      atau file Audiobook buku ini.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/admin?tab=buku&edit=${book.id}`}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
                    >
                      <Pencil className="w-4 h-4 text-[#AEDDBB]" />
                      Edit Buku Ini
                    </Link>
                    <Link
                      href="/admin"
                      className="px-4 py-2.5 rounded-xl border border-[#D7E6DC] bg-white text-[#6B5850] text-sm font-bold hover:bg-[#EDF6EF] transition"
                    >
                      Dashboard
                    </Link>
                  </div>
                </div>
              ) : !currentUser ? (
                <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#6B5850]">
                    Masuk ke akun Anda untuk memberi bintang dan komentar.
                  </p>
                  <Link
                    href={`/masuk?next=/buku/${book.id}#ulasan`}
                    className="shrink-0 px-4 py-2 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-bold text-center"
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

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#4A3C36]">
                  Ulasan Pembaca ({filteredReviews.length})
                </h3>
                <span className="text-xs font-semibold text-[#234730] bg-[#AEDDBB] px-3 py-1 rounded-full border border-[#84BE96]">
                  Pencet ulasan untuk detail
                </span>
              </div>

              {filteredReviews.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#D7E6DC] p-8 text-center text-sm text-[#88766E]">
                  Belum ada ulasan untuk filter ini.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReviews.map((review) => (
                    <button
                      key={review.id}
                      type="button"
                      onClick={() => setSelectedReview(review)}
                      className="w-full text-left rounded-2xl bg-white border border-[#D7E6DC] p-5 hover:border-[#6B5850] hover:shadow-md transition cursor-pointer group"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#6B5850] text-[#AEDDBB] text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(review.userName)}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-[#4A3C36]">
                                {review.userName}
                              </span>
                              {review.verifiedBorrower && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#AEDDBB] text-[#234730] text-[10px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Pernah Meminjam
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#88766E]">
                              {formatShortDate(review.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EDF6EF] text-[#6B5850] text-[11px] font-bold border border-[#D7E6DC]">
                            {review.ratingLabel}
                          </span>
                          <StarDisplay rating={review.rating} size="xs" showValue />
                        </div>
                      </div>

                      <h4 className="font-display font-bold text-base text-[#4A3C36] mt-3 group-hover:text-[#6B5850]">
                        “{review.title}”
                      </h4>
                      <p className="text-sm text-[#6B5850] mt-1 line-clamp-2 leading-relaxed">
                        {review.comment}
                      </p>

                      <div className="mt-3 pt-2.5 border-t border-[#D7E6DC]/80 flex items-center justify-between text-xs text-[#88766E]">
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3.5 h-3.5" />
                          {review.helpfulUserIds.length} terbantu
                        </span>
                        <span className="font-bold text-[#234730] group-hover:underline">
                          Lihat detail →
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
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#88766E]">
          Memuat detail buku...
        </div>
      }
    >
      <BookDetailContent />
    </Suspense>
  );
}
