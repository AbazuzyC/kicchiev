"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { PdfViewer } from "@/components/PdfViewer";
import { useLibrary } from "@/context/LibraryContext";
import { SEED_BASE_TIME } from "@/data/seed";
import { formatRemainingTime, formatShortDate } from "@/lib/format";
import { getBookById } from "@/lib/library-engine";

function ReadPdfContent() {
  const params = useParams<{ id: string }>();
  const bookId = params?.id || "";
  const book = getBookById(bookId);

  const {
    hydrated,
    currentUser,
    getUserBookStatus,
    getBookAvailability,
    returnBook,
    simulateExpireLoan,
    runReconcileNow,
  } = useLibrary();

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

  // Enforce exact 7-day expiry the instant clock crosses expiresAt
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
        <h1 className="font-display text-3xl font-bold text-[#4A3230]">
          Buku Tidak Ditemukan
        </h1>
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

  if (!hydrated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#8A6A66]">
        Memeriksa akses peminjaman PDF...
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
        <div className="rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-8 text-center space-y-5 shadow-md">
          <div
            className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
              isExpired
                ? "bg-[#FCE8E4] text-[#B84A39]"
                : "bg-[#D0F8FF] text-[#1E5B63]"
            }`}
          >
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                isExpired
                  ? "bg-[#FCE8E4] text-[#B84A39]"
                  : "bg-[#D0F8FF] text-[#1E5B63]"
              }`}
            >
              {!currentUser
                ? "Autentikasi Diperlukan"
                : isExpired
                ? "Akses Peminjaman 7 Hari Berakhir"
                : isQueued
                ? `Dalam Antrean #${userStatus.queuePosition}`
                : "Akses PDF Belum Aktif"}
            </span>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4A3230]">
              {book.title}
            </h1>

            <p className="text-sm text-[#694A47] leading-relaxed max-w-lg mx-auto">
              {!currentUser
                ? "Silakan masuk ke akun Pustaka Kicchiev Anda dan pinjam buku ini terlebih dahulu untuk membuka pembaca PDF."
                : isExpired
                ? "Masa pinjam 1 minggu (7 hari) untuk buku ini telah habis, sehingga akses PDF otomatis ditutup dan eksemplar dikembalikan ke katalog."
                : isQueued
                ? `Anda sedang berada di antrean posisi #${userStatus.queuePosition}. Begitu ada eksemplar yang kembali dan di-ACC, PDF Reader akan langsung terbuka.`
                : availability.availableCopies > 0
                ? "Anda belum meminjam buku ini. Masih tersedia eksemplar untuk dipinjam selama 7 hari."
                : "Anda belum memiliki akses aktif dan semua eksemplar sedang dipinjam. Masuk antrean untuk mendapatkan giliran baca."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!currentUser ? (
              <Link
                href={`/masuk?next=/buku/${book.id}`}
                className="px-6 py-3 rounded-xl bg-[#694A47] text-[#FFF0DE] text-sm font-bold hover:bg-[#4A3230] transition"
              >
                Masuk Akun
              </Link>
            ) : (
              <Link
                href={`/buku/${book.id}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#694A47] text-[#FFF0DE] text-sm font-bold hover:bg-[#4A3230] transition"
              >
                <BookOpen className="w-4 h-4 text-[#D0F8FF]" />
                {isExpired
                  ? "Pinjam / Antre Lagi"
                  : isQueued
                  ? "Lihat Status Antrean"
                  : "Pinjam Buku di Halaman Detail"}
              </Link>
            )}

            <Link
              href="/rak-saya"
              className="px-5 py-3 rounded-xl border border-[#E3CBB1] text-sm font-bold text-[#694A47] hover:bg-[#F2DEC6]/60 transition"
            >
              Ke Rak Saya
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeLoan = userStatus.activeLoan!;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      {/* Reader Header Strip */}
      <div className="rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/buku/${book.id}`}
            className="p-2 rounded-xl bg-[#FFF0DE] border border-[#E3CBB1] text-[#694A47] hover:bg-[#D0F8FF] transition shrink-0"
            aria-label="Kembali ke detail buku"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-bold text-base sm:text-lg text-[#4A3230] truncate">
                {book.title}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-[11px] font-bold">
                <ShieldCheck className="w-3 h-3" />
                Copy #{activeLoan.copyNumber} • Di-ACC
              </span>
            </div>
            <p className="text-xs text-[#8A6A66] truncate">
              {book.author} • Batas baca: {formatShortDate(activeLoan.expiresAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF0DE] border border-[#E3CBB1] font-mono-code text-xs font-bold text-[#694A47]">
            <Clock className="w-3.5 h-3.5 text-[#1E5B63]" />
            {formatRemainingTime(activeLoan.expiresAt, now)}
          </span>

          <button
            type="button"
            onClick={() => simulateExpireLoan(activeLoan.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCE8E4] border border-[#E0A79E] text-[#B84A39] text-xs font-bold hover:opacity-90 transition cursor-pointer"
          >
            Uji Masa Pinjam 7 Hari Habis
          </button>

          <button
            type="button"
            onClick={() => returnBook(activeLoan.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#694A47] text-[#FFF0DE] text-xs font-bold hover:bg-[#4A3230] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Kembalikan Buku
          </button>
        </div>
      </div>

      {/* Actual PDF.js Viewer */}
      <PdfViewer pdfUrl={book.pdfUrl} title={book.title} />
    </div>
  );
}

export default function ReadPdfPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#8A6A66]">
          Memuat pembaca PDF...
        </div>
      }
    >
      <ReadPdfContent />
    </Suspense>
  );
}
