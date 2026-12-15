"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  History,
  LogIn,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { useLibrary } from "@/context/LibraryContext";
import { DEMO_USERS, SEED_BASE_TIME } from "@/data/seed";
import {
  LOAN_DURATION_MS,
  formatDateTime,
  formatRemainingTime,
  formatShortDate,
} from "@/lib/format";

type ShelfTab = "pinjaman" | "antrean" | "riwayat" | "notifikasi";

function RakSayaInner({ initialTab }: { initialTab: ShelfTab }) {
  const {
    currentUser,
    isAdmin,
    state,
    userNotifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    returnBook,
    cancelQueue,
    simulateExpireLoan,
    simulateFreeCopyForQueue,
    switchDemoAccount,
    getBookById,
    getBookAvailability,
    runReconcileNow,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<ShelfTab>(initialTab);
  const [now, setNow] = useState<number>(SEED_BASE_TIME);

  useEffect(() => {
    const syncTimer = window.setTimeout(() => setNow(Date.now()), 0);
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(id);
    };
  }, []);

  const activeLoans = useMemo(() => {
    if (!currentUser) return [];
    return state.loans
      .filter((l) => l.userId === currentUser.id && l.status === "active")
      .sort((a, b) => a.expiresAt - b.expiresAt);
  }, [currentUser, state.loans]);

  useEffect(() => {
    if (activeLoans.some((l) => now >= l.expiresAt)) {
      runReconcileNow();
    }
  }, [activeLoans, now, runReconcileNow]);

  const userQueues = useMemo(() => {
    if (!currentUser) return [];
    return state.queues
      .filter((q) => q.userId === currentUser.id)
      .sort((a, b) => a.joinedAt - b.joinedAt);
  }, [currentUser, state.queues]);

  const historyLoans = useMemo(() => {
    if (!currentUser) return [];
    return state.loans
      .filter((l) => l.userId === currentUser.id && l.status !== "active")
      .sort((a, b) => b.borrowedAt - a.borrowedAt);
  }, [currentUser, state.loans]);

  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-3xl bg-white border border-[#D7E6DC] p-8 text-center space-y-6 shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] flex items-center justify-center">
            <BookMarked className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-[#4A3C36]">
              Rak Pinjaman & Antrean
            </h1>
            <p className="text-sm text-[#6B5850] max-w-md mx-auto">
              Masuk untuk melihat pinjaman 7 hari, antrean, PDF & Audiobook
              aktif, serta notifikasi ACC.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/masuk?next=/rak-saya"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
            >
              <LogIn className="w-4 h-4" />
              Masuk Akun
            </Link>
            <Link
              href="/daftar?next=/rak-saya"
              className="px-5 py-3 rounded-xl border border-[#D7E6DC] text-sm font-bold text-[#6B5850] hover:bg-[#EDF6EF] transition"
            >
              Daftar Akun
            </Link>
          </div>

          <div className="pt-4 border-t border-[#D7E6DC] space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#88766E]">
              Masuk Cepat Akun Demo
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {DEMO_USERS.slice(0, 3).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => switchDemoAccount(u.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7FBF8] border border-[#D7E6DC] hover:bg-[#AEDDBB] hover:border-[#84BE96] text-xs font-bold text-[#4A3C36] transition cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#234730]" />
                  {u.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="rounded-3xl bg-white border border-[#D7E6DC] p-8 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#6B5850] text-[#AEDDBB] flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#4A3C36]">
              Akun Admin Tidak Memiliki Rak Peminjaman
            </h1>
            <p className="text-sm text-[#6B5850]">
              Sebagai Admin, Anda hanya mengelola koleksi, sampul, audiobook,
              serta statistik pembaca melalui Dashboard Admin.
            </p>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition"
          >
            <ShieldCheck className="w-4 h-4 text-[#AEDDBB]" />
            Buka Dashboard Admin
          </Link>
        </div>
      </div>
    );
  }

  const tabs: { id: ShelfTab; label: string; count: number; icon: React.ElementType }[] = [
    { id: "pinjaman", label: "Sedang Dipinjam", count: activeLoans.length, icon: BookOpen },
    { id: "antrean", label: "Dalam Antrean", count: userQueues.length, icon: Clock },
    { id: "riwayat", label: "Riwayat & Kedaluwarsa", count: historyLoans.length, icon: History },
    { id: "notifikasi", label: "Notifikasi", count: unreadNotificationsCount, icon: Bell },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold mb-2">
            Rak Digital • {currentUser.name}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3C36]">
            Rak Saya
          </h1>
        </div>
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs sm:text-sm font-bold hover:bg-[#4A3C36] transition self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4 text-[#AEDDBB]" />
          Cari Buku Lain
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? "bg-[#AEDDBB] border-[#84BE96] text-[#234730] shadow-xs"
                  : "bg-white border-[#D7E6DC] text-[#6B5850] hover:bg-[#EDF6EF]"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono-code ${
                  active ? "bg-[#234730] text-[#AEDDBB]" : "bg-[#F7FBF8] text-[#6B5850]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ACTIVE LOANS */}
      {activeTab === "pinjaman" && (
        <div className="space-y-4">
          {activeLoans.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#D7E6DC] p-10 text-center space-y-3">
              <p className="font-display text-xl font-bold text-[#4A3C36]">
                Belum ada buku yang sedang dipinjam
              </p>
              <Link
                href="/katalog"
                className="inline-block px-5 py-2.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold"
              >
                Buka Katalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeLoans.map((loan) => {
                const book = getBookById(loan.bookId);
                if (!book) return null;
                const remainingMs = Math.max(0, loan.expiresAt - now);
                const progressPct = Math.min(
                  100,
                  Math.max(4, Math.round((remainingMs / LOAN_DURATION_MS) * 100))
                );

                return (
                  <div
                    key={loan.id}
                    className="rounded-3xl bg-white border border-[#D7E6DC] p-5 flex gap-4 shadow-xs"
                  >
                    <Link href={`/buku/${book.id}`} className="w-24 shrink-0">
                      <BookCover book={book} size="sm" />
                    </Link>

                    <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#AEDDBB] text-[#234730] text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Copy #{loan.copyNumber} • Aktif
                          </span>
                          {book.hasAudiobook && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EDF6EF] border border-[#D7E6DC] text-[#234730] text-[10px] font-bold">
                              <Headphones className="w-3 h-3" />
                              Audiobook
                            </span>
                          )}
                        </div>

                        <Link href={`/buku/${book.id}`}>
                          <h3 className="font-display font-bold text-lg text-[#4A3C36] hover:underline truncate">
                            {book.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-[#88766E] truncate">
                          {book.author} • EISBN {book.eisbn}
                        </p>

                        <div className="mt-3 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="text-[#6B5850]">Sisa 7 Hari</span>
                            <span className="font-mono-code text-[#234730]">
                              {formatRemainingTime(loan.expiresAt, now)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#EDF6EF] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#6B5850]"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/baca/${book.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#AEDDBB]" />
                          Baca PDF
                        </Link>
                        {book.hasAudiobook && (
                          <Link
                            href={`/baca/${book.id}?mode=audio`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold hover:brightness-95 transition"
                          >
                            <Headphones className="w-3.5 h-3.5" />
                            Audiobook
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => returnBook(loan.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#D7E6DC] bg-white text-[#6B5850] text-xs font-bold hover:bg-[#EDF6EF] transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Kembalikan
                        </button>
                        <button
                          type="button"
                          onClick={() => simulateExpireLoan(loan.id)}
                          className="px-3 py-2 rounded-xl bg-[#FBECE9] text-[#A64438] text-xs font-bold hover:opacity-90 transition cursor-pointer"
                        >
                          Simulasi 7 Hari Berlalu
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUEUES */}
      {activeTab === "antrean" && (
        <div className="space-y-4">
          {userQueues.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#D7E6DC] p-10 text-center space-y-3">
              <p className="font-display text-xl font-bold text-[#4A3C36]">
                Tidak ada antrean aktif
              </p>
              <Link
                href="/katalog?status=antre"
                className="inline-block px-5 py-2.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold"
              >
                Lihat Buku yang Sedang Antre
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {userQueues.map((entry) => {
                const book = getBookById(entry.bookId);
                if (!book) return null;
                const avail = getBookAvailability(book.id);
                const position =
                  avail.queueEntries.findIndex((q) => q.id === entry.id) + 1;

                return (
                  <div
                    key={entry.id}
                    className="rounded-3xl bg-white border border-[#D7E6DC] p-5 flex gap-4 shadow-xs"
                  >
                    <Link href={`/buku/${book.id}`} className="w-24 shrink-0">
                      <BookCover book={book} size="sm" />
                    </Link>

                    <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-[11px] font-bold">
                            <Clock className="w-3 h-3" />
                            Posisi #{position || 1}
                          </span>
                          <span className="text-[11px] text-[#88766E]">
                            Masuk {formatShortDate(entry.joinedAt)}
                          </span>
                        </div>
                        <Link href={`/buku/${book.id}`}>
                          <h3 className="font-display font-bold text-lg text-[#4A3C36] hover:underline truncate">
                            {book.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-[#88766E] mt-0.5">
                          {book.totalCopies} eksemplar •{" "}
                          {avail.soonestReturnAt
                            ? `Copy tercepat kembali ${formatRemainingTime(
                                avail.soonestReturnAt,
                                now
                              )}`
                            : "Menunggu giliran"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => simulateFreeCopyForQueue(book.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold hover:brightness-95 transition cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Simulasi Copy Tersedia (ACC)
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelQueue(book.id)}
                          className="px-3.5 py-2 rounded-xl border border-[#D7E6DC] text-xs font-bold text-[#6B5850] hover:bg-[#FBECE9] hover:text-[#A64438] transition cursor-pointer"
                        >
                          Batalkan
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HISTORY & EXPIRED */}
      {activeTab === "riwayat" && (
        <div className="space-y-3">
          {historyLoans.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#D7E6DC] p-10 text-center text-sm text-[#88766E]">
              Belum ada riwayat peminjaman.
            </div>
          ) : (
            historyLoans.map((loan) => {
              const book = getBookById(loan.bookId);
              if (!book) return null;
              const isExpired = loan.status === "expired";
              return (
                <div
                  key={loan.id}
                  className="rounded-2xl bg-white border border-[#D7E6DC] p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isExpired
                            ? "bg-[#FBECE9] text-[#A64438]"
                            : "bg-[#EDF6EF] text-[#234730]"
                        }`}
                      >
                        {isExpired
                          ? "Masa Pinjam 7 Hari Habis (Akses Ditutup)"
                          : "Dikembalikan Lebih Awal"}
                      </span>
                      <span className="font-mono-code text-[11px] text-[#88766E]">
                        Copy #{loan.copyNumber}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#4A3C36]">
                      {book.title}
                    </h3>
                    <p className="text-xs text-[#88766E]">
                      Dipinjam {formatShortDate(loan.borrowedAt)} • Berakhir{" "}
                      {formatShortDate(loan.returnedAt || loan.expiresAt)}
                    </p>
                  </div>

                  <Link
                    href={`/buku/${book.id}`}
                    className="px-4 py-2 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
                  >
                    Pinjam / Antre Lagi
                  </Link>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: NOTIFICATIONS */}
      {activeTab === "notifikasi" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#88766E]">
              Notifikasi otomatis ACC antrean dan masa pinjam 7 hari.
            </p>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="px-3.5 py-1.5 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold cursor-pointer"
              >
                Tandai Semua Dibaca
              </button>
            )}
          </div>

          {userNotifications.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#D7E6DC] p-10 text-center text-sm text-[#88766E]">
              Belum ada notifikasi.
            </div>
          ) : (
            <div className="space-y-2.5">
              {userNotifications.map((notif) => (
                <Link
                  key={notif.id}
                  href={`/buku/${notif.bookId}`}
                  onClick={() => markNotificationRead(notif.id)}
                  className={`block rounded-2xl border p-4 transition ${
                    notif.read
                      ? "bg-white border-[#D7E6DC]"
                      : "bg-[#AEDDBB]/35 border-[#84BE96]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#4A3C36]">
                      {notif.bookTitle}
                    </span>
                    <span className="text-[11px] text-[#88766E]">
                      {formatDateTime(notif.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#6B5850] mt-1">
                    {notif.message}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RakSayaContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") as ShelfTab | null;
  const validTab: ShelfTab =
    tabParam &&
    ["pinjaman", "antrean", "riwayat", "notifikasi"].includes(tabParam)
      ? tabParam
      : "pinjaman";

  return <RakSayaInner key={validTab} initialTab={validTab} />;
}

export default function RakSayaPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat Rak Saya...
        </div>
      }
    >
      <RakSayaContent />
    </Suspense>
  );
}
