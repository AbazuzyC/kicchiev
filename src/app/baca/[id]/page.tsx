"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Headphones,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { AudiobookPlayer } from "@/components/AudiobookPlayer";
import { PdfViewer } from "@/components/PdfViewer";
import { useLibrary } from "@/context/LibraryContext";
import { SEED_BASE_TIME } from "@/data/seed";
import { formatRemainingTime, formatShortDate } from "@/lib/format";

function ReadPdfContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const bookId = params?.id || "";
  const initialAudioMode = searchParams.get("mode") === "audio";

  const {
    hydrated,
    currentUser,
    getBookById,
    getUserBookStatus,
    getBookAvailability,
    returnBook,
    simulateExpireLoan,
    runReconcileNow,
  } = useLibrary();

  const book = getBookById(bookId);
  const [mode, setMode] = useState<"pdf" | "audio">(
    initialAudioMode ? "audio" : "pdf"
  );
  const [now, setNow] = useState<number>(SEED_BASE_TIME);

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

  const userStatus = useMemo(
    () => (book ? getUserBookStatus(book.id) : { kind: "none" as const }),
    [book, getUserBookStatus]
  );

  useEffect(() => {
    if (
      userStatus.kind === "active_loan" &&
      userStatus.activeLoan &&
      now >= userStatus.activeLoan.expiresAt
    ) {
      runReconcileNow();
    }
  }, [userStatus, now, runReconcileNow]);

  if (!book) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#4A3C36]">
          Buku Tidak Ditemukan
        </h1>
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

  if (!hydrated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#88766E]">
        Memeriksa akses peminjaman...
      </div>
    );
  }

  const hasValidAccess =
    Boolean(currentUser) &&
    userStatus.kind === "active_loan" &&
    Boolean(userStatus.activeLoan) &&
    now < userStatus.activeLoan!.expiresAt;

  if (!hasValidAccess) {
    const availability = getBookAvailability(book.id);
    const isExpired = userStatus.kind === "expired_loan";
    const isQueued = userStatus.kind === "queued";

    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="rounded-3xl bg-white border border-[#D7E6DC] p-8 text-center space-y-5 shadow-sm">
          <div
            className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
              isExpired
                ? "bg-[#FBECE9] text-[#A64438]"
                : "bg-[#AEDDBB] text-[#234730]"
            }`}
          >
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                isExpired
                  ? "bg-[#FBECE9] text-[#A64438]"
                  : "bg-[#AEDDBB] text-[#234730]"
              }`}
            >
              {!currentUser
                ? "Autentikasi Diperlukan"
                : isExpired
                ? "Akses Peminjaman 7 Hari Berakhir"
                : isQueued
                ? `Dalam Antrean #${userStatus.queuePosition}`
                : "Akses Belum Aktif"}
            </span>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4A3C36]">
              {book.title}
            </h1>

            <p className="text-sm text-[#6B5850] leading-relaxed max-w-lg mx-auto">
              {!currentUser
                ? "Masuk ke akun Kicchiev Anda dan pinjam buku ini untuk membuka PDF Reader dan Audiobook."
                : isExpired
                ? "Masa pinjam 1 minggu (7 hari) telah berakhir, sehingga akses PDF & Audiobook otomatis ditutup."
                : isQueued
                ? `Anda berada di antrean posisi #${userStatus.queuePosition}. Akses otomatis terbuka saat di-ACC.`
                : availability.availableCopies > 0
                ? "Pinjam buku ini di halaman detail untuk langsung membaca PDF & mendengar Audiobook."
                : "Semua eksemplar sedang dipinjam. Masuk antrean untuk mendapatkan giliran."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!currentUser ? (
              <Link
                href={`/masuk?next=/buku/${book.id}`}
                className="px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
              >
                Masuk Akun
              </Link>
            ) : (
              <Link
                href={`/buku/${book.id}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
              >
                <BookOpen className="w-4 h-4 text-[#AEDDBB]" />
                {isExpired
                  ? "Pinjam / Antre Lagi"
                  : isQueued
                  ? "Lihat Status Antrean"
                  : "Pinjam Buku"}
              </Link>
            )}

            <Link
              href="/rak-saya"
              className="px-5 py-3 rounded-xl border border-[#D7E6DC] text-sm font-bold text-[#6B5850] hover:bg-[#EDF6EF] transition"
            >
              Ke Rak Saya
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeLoan = userStatus.activeLoan!;
  const effectiveMode =
    mode === "audio" && book.hasAudiobook ? "audio" : "pdf";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      {/* Reader Header Strip */}
      <div className="rounded-2xl bg-white border border-[#D7E6DC] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/buku/${book.id}`}
            className="p-2 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-[#6B5850] hover:bg-[#AEDDBB] transition shrink-0"
            aria-label="Kembali ke detail buku"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-bold text-base sm:text-lg text-[#4A3C36] truncate">
                {book.title}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-[11px] font-bold">
                <ShieldCheck className="w-3 h-3" />
                Copy #{activeLoan.copyNumber} • Di-ACC
              </span>
            </div>
            <p className="text-xs text-[#88766E] truncate">
              {book.author} • Batas akses: {formatShortDate(activeLoan.expiresAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* PDF / Audiobook Mode Switcher */}
          {book.hasAudiobook && (
            <div className="inline-flex rounded-full border border-[#D7E6DC] bg-[#F7FBF8] p-0.5">
              <button
                type="button"
                onClick={() => setMode("pdf")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  effectiveMode === "pdf"
                    ? "bg-[#6B5850] text-[#F7FBF8]"
                    : "text-[#6B5850]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Baca PDF
              </button>
              <button
                type="button"
                onClick={() => setMode("audio")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  effectiveMode === "audio"
                    ? "bg-[#AEDDBB] text-[#234730]"
                    : "text-[#6B5850]"
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                Dengar Audiobook
              </button>
            </div>
          )}

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EDF6EF] border border-[#D7E6DC] font-mono-code text-xs font-bold text-[#234730]">
            <Clock className="w-3.5 h-3.5" />
            {formatRemainingTime(activeLoan.expiresAt, now)}
          </span>

          <button
            type="button"
            onClick={() => simulateExpireLoan(activeLoan.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FBECE9] border border-[#E5B5AE] text-[#A64438] text-xs font-bold hover:opacity-90 transition cursor-pointer"
          >
            Uji Masa Pinjam 7 Hari Habis
          </button>

          <button
            type="button"
            onClick={() => returnBook(activeLoan.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Kembalikan
          </button>
        </div>
      </div>

      {effectiveMode === "audio" ? (
        <AudiobookPlayer book={book} />
      ) : (
        <PdfViewer book={book} />
      )}
    </div>
  );
}

export default function ReadPdfPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#88766E]">
          Memuat pembaca...
        </div>
      }
    >
      <ReadPdfContent />
    </Suspense>
  );
}
