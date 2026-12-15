"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookMarked,
  BookOpen,
  Compass,
  LogIn,
  LogOut,
  Menu,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { BOOKS_CATALOG } from "@/data/seed";
import { useLibrary } from "@/context/LibraryContext";
import { formatShortDate } from "@/lib/format";
import { searchBooksGeneral } from "@/lib/library-engine";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    logout,
    unreadNotificationsCount,
    userNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    getBookAvailability,
  } = useLibrary();

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const quickResults = useMemo(() => {
    if (!query.trim()) return [];
    return searchBooksGeneral(BOOKS_CATALOG, query).slice(0, 5);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    setMobileMenuOpen(false);
    const trimmed = query.trim();
    router.push(trimmed ? `/katalog?q=${encodeURIComponent(trimmed)}` : "/katalog");
  };

  const navLinks = [
    { href: "/", label: "Beranda", icon: BookOpen },
    { href: "/katalog", label: "Katalog", icon: Compass },
    { href: "/rak-saya", label: "Rak Saya", icon: BookMarked },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FFF0DE]/95 backdrop-blur-md border-b border-[#E3CBB1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-18 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 group"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="w-10 h-10 rounded-xl bg-[#694A47] text-[#D0F8FF] flex items-center justify-center shadow-xs group-hover:bg-[#4A3230] transition">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-display font-bold text-lg text-[#4A3230] block">
                Pustaka Kicchiev
              </span>
              <span className="text-[11px] font-medium text-[#8A6A66] hidden sm:block">
                Perpustakaan Digital Online
              </span>
            </div>
          </Link>

          {/* Desktop General Search */}
          <div
            ref={searchContainerRef}
            className="relative flex-1 max-w-md hidden md:block"
          >
            <form onSubmit={handleSearchSubmit}>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#8A6A66] absolute left-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari judul, pengarang, penerbit, EISBN..."
                  className="w-full pl-10 pr-20 py-2 rounded-full bg-[#FFF8EF] border border-[#E3CBB1] text-sm text-[#4A3230] placeholder:text-[#8A6A66]/80 focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
                  aria-label="Pencarian buku umum"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 px-3 py-1 rounded-full bg-[#694A47] text-[#FFF0DE] text-xs font-semibold hover:bg-[#4A3230] transition cursor-pointer"
                >
                  Cari
                </button>
              </div>
            </form>

            {/* Instant Search Dropdown */}
            {searchFocused && query.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1] shadow-xl overflow-hidden z-50">
                {quickResults.length === 0 ? (
                  <div className="p-4 text-xs text-[#8A6A66] text-center">
                    Tidak ditemukan koleksi untuk “{query}”.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E3CBB1]/70">
                    {quickResults.map((book) => {
                      const avail = getBookAvailability(book.id);
                      return (
                        <Link
                          key={book.id}
                          href={`/buku/${book.id}`}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#FFF0DE] transition"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#4A3230] truncate">
                              {book.title}
                            </p>
                            <p className="text-[11px] text-[#8A6A66] truncate">
                              {book.author} • {book.category} • EISBN {book.eisbn}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              avail.availableCopies > 0
                                ? "bg-[#D0F8FF] text-[#1E5B63]"
                                : "bg-[#FCE8E4] text-[#B84A39]"
                            }`}
                          >
                            {avail.availableCopies > 0
                              ? `${avail.availableCopies}/${avail.totalCopies} Tersedia`
                              : `Antre (${avail.queueCount})`}
                          </span>
                        </Link>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full px-4 py-2.5 text-xs font-bold text-[#694A47] bg-[#FFF0DE]/60 hover:bg-[#D0F8FF]/60 transition text-center cursor-pointer"
                    >
                      Lihat semua hasil di Katalog →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Navigation & Account */}
          <div className="hidden lg:flex items-center gap-2">
            <nav className="flex items-center gap-1 mr-1" aria-label="Navigasi utama">
              {navLinks.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition ${
                      active
                        ? "bg-[#D0F8FF] text-[#1E5B63] border border-[#96C1C5]"
                        : "text-[#694A47] hover:bg-[#F2DEC6]/60"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {currentUser ? (
              <div className="flex items-center gap-2">
                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    className="relative p-2.5 rounded-full bg-[#FFF8EF] border border-[#E3CBB1] text-[#694A47] hover:bg-[#D0F8FF]/60 transition cursor-pointer"
                    aria-label="Notifikasi perpustakaan"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#694A47] text-[#D0F8FF] text-[10px] font-bold flex items-center justify-center">
                        {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1] shadow-xl overflow-hidden z-50">
                      <div className="flex items-center justify-between px-4 py-3 bg-[#FFF0DE] border-b border-[#E3CBB1]">
                        <span className="text-xs font-bold text-[#4A3230]">
                          Notifikasi Antrean & Pinjaman
                        </span>
                        {unreadNotificationsCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="text-[11px] font-semibold text-[#694A47] hover:underline cursor-pointer"
                          >
                            Tandai dibaca
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-[#E3CBB1]/70">
                        {userNotifications.length === 0 ? (
                          <p className="p-4 text-xs text-[#8A6A66] text-center">
                            Belum ada notifikasi.
                          </p>
                        ) : (
                          userNotifications.slice(0, 6).map((n) => (
                            <Link
                              key={n.id}
                              href={`/buku/${n.bookId}`}
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifOpen(false);
                              }}
                              className={`block px-4 py-3 hover:bg-[#FFF0DE]/80 transition ${
                                !n.read ? "bg-[#D0F8FF]/30" : ""
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#4A3230] truncate">
                                  {n.bookTitle}
                                </span>
                                <span className="text-[10px] text-[#8A6A66] shrink-0">
                                  {formatShortDate(n.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-[#694A47] mt-1 leading-relaxed">
                                {n.message}
                              </p>
                            </Link>
                          ))
                        )}
                      </div>
                      <Link
                        href="/rak-saya?tab=notifikasi"
                        onClick={() => setNotifOpen(false)}
                        className="block text-center py-2.5 text-xs font-bold text-[#694A47] bg-[#FFF0DE]/60 border-t border-[#E3CBB1] hover:bg-[#D0F8FF]/50 transition"
                      >
                        Buka Semua di Rak Saya →
                      </Link>
                    </div>
                  )}
                </div>

                {/* User Pill */}
                <Link
                  href="/rak-saya"
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full bg-[#FFF8EF] border border-[#E3CBB1] hover:border-[#694A47]/50 transition"
                >
                  <span className="w-7 h-7 rounded-full bg-[#694A47] text-[#D0F8FF] text-xs font-bold flex items-center justify-center">
                    {currentUser.avatarInitials}
                  </span>
                  <span className="text-xs font-bold text-[#4A3230] max-w-28 truncate">
                    {currentUser.name}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={logout}
                  className="p-2.5 rounded-full border border-[#E3CBB1] bg-[#FFF8EF] text-[#694A47] hover:bg-[#FCE8E4] hover:text-[#B84A39] transition cursor-pointer"
                  title="Keluar akun"
                  aria-label="Keluar akun"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/masuk"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#694A47]/40 text-sm font-semibold text-[#694A47] hover:bg-[#F2DEC6]/60 transition"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#694A47] text-[#FFF0DE] text-sm font-semibold hover:bg-[#4A3230] transition"
                >
                  <UserPlus className="w-4 h-4 text-[#D0F8FF]" />
                  Daftar
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl bg-[#FFF8EF] border border-[#E3CBB1] text-[#694A47] cursor-pointer"
            aria-label="Toggle menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden pb-4 pt-2 space-y-3 border-t border-[#E3CBB1]">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#8A6A66] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul, pengarang, EISBN..."
                className="w-full pl-10 pr-16 py-2.5 rounded-full bg-[#FFF8EF] border border-[#E3CBB1] text-sm text-[#4A3230]"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[#694A47] text-[#FFF0DE] text-xs font-semibold"
              >
                Cari
              </button>
            </form>

            <div className="grid grid-cols-3 gap-2">
              {navLinks.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border ${
                      active
                        ? "bg-[#D0F8FF] border-[#96C1C5] text-[#1E5B63]"
                        : "bg-[#FFF8EF] border-[#E3CBB1] text-[#694A47]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {currentUser ? (
              <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-[#694A47] text-[#D0F8FF] text-xs font-bold flex items-center justify-center shrink-0">
                    {currentUser.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#4A3230] truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-[#8A6A66] truncate">
                      {unreadNotificationsCount} notifikasi belum dibaca
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#FCE8E4] text-[#B84A39] text-xs font-bold"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/masuk"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 rounded-xl border border-[#694A47]/40 text-center text-xs font-bold text-[#694A47]"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 rounded-xl bg-[#694A47] text-center text-xs font-bold text-[#FFF0DE]"
                >
                  Daftar Akun
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
