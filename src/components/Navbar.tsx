"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookMarked,
  BookOpen,
  Compass,
  Images,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useLibrary } from "@/context/LibraryContext";
import { formatShortDate } from "@/lib/format";
import { searchBooksGeneral } from "@/lib/library-engine";

export function Navbar({
  sidebarOpen = true,
  onToggleSidebar,
}: {
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    books,
    currentUser,
    isAdmin,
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
    return searchBooksGeneral(books, query).slice(0, 5);
  }, [books, query]);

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
    { href: "/galeri", label: "Galeri", icon: Images },
    ...(isAdmin
      ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
      : [{ href: "/rak-saya", label: "Rak Saya", icon: BookMarked }]),
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F7FBF8]/95 backdrop-blur-md border-b border-[#D7E6DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Sidebar Toggle + Brand: Kicchiev (hidden on lg desktop when sidebar is open to avoid duplicate branding) */}
          <div
            className={`flex items-center gap-2.5 shrink-0 ${
              onToggleSidebar && sidebarOpen ? "lg:hidden" : ""
            }`}
          >
            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="p-1 text-[#6B5850] hover:text-[#4A3C36] transition cursor-pointer"
                title={sidebarOpen ? "Tutup Sidebar" : "Buka Sidebar"}
                aria-label={sidebarOpen ? "Tutup Sidebar" : "Buka Sidebar"}
              >
                <Menu className="w-6 h-6" />
              </button>
            )}
            <Link
              href="/"
              className="flex items-center gap-2 shrink-0 group"
              onClick={() => setMobileMenuOpen(false)}
            >
              <BrandLogo className="w-7 h-7 text-[#6B5850] group-hover:text-[#4A3C36] transition" />
              <span className="font-display font-bold text-xl text-[#4A3C36] tracking-tight">
                Kicchiev
              </span>
            </Link>
          </div>

          {/* Desktop General Search */}
          <div
            ref={searchContainerRef}
            className="relative flex-1 max-w-md hidden md:block"
          >
            <form onSubmit={handleSearchSubmit}>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#88766E] absolute left-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari judul, pengarang, EISBN..."
                  className="w-full pl-10 pr-16 py-2 rounded-full bg-white border border-[#D7E6DC] text-sm text-[#4A3C36] placeholder:text-[#88766E]/80 focus:outline-none focus:border-[#6B5850] focus:ring-2 focus:ring-[#AEDDBB]"
                  aria-label="Pencarian buku umum"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 px-3 py-1 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-semibold hover:bg-[#4A3C36] transition cursor-pointer"
                >
                  Cari
                </button>
              </div>
            </form>

            {searchFocused && query.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white border border-[#D7E6DC] shadow-xl overflow-hidden z-50">
                {quickResults.length === 0 ? (
                  <div className="p-4 text-xs text-[#88766E] text-center">
                    Tidak ditemukan koleksi untuk “{query}”.
                  </div>
                ) : (
                  <div className="divide-y divide-[#D7E6DC]/70">
                    {quickResults.map((book) => {
                      const avail = getBookAvailability(book.id);
                      return (
                        <Link
                          key={book.id}
                          href={`/buku/${book.id}`}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#EDF6EF] transition"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#4A3C36] truncate">
                              {book.title}
                            </p>
                            <p className="text-[11px] text-[#88766E] truncate">
                              {book.author} • {book.category}
                              {book.hasAudiobook ? " • Audiobook" : ""}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              avail.availableCopies > 0
                                ? "bg-[#AEDDBB] text-[#234730]"
                                : "bg-[#FBECE9] text-[#A64438]"
                            }`}
                          >
                            {avail.availableCopies > 0
                              ? `${avail.availableCopies}/${avail.totalCopies}`
                              : `Antre (${avail.queueCount})`}
                          </span>
                        </Link>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full px-4 py-2.5 text-xs font-bold text-[#6B5850] bg-[#F7FBF8] hover:bg-[#AEDDBB]/50 transition text-center cursor-pointer"
                    >
                      Lihat semua di Katalog →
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
                        ? "bg-[#AEDDBB] text-[#234730] border border-[#84BE96]"
                        : "text-[#6B5850] hover:bg-[#EDF6EF]"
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
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    className="relative p-2 rounded-full bg-white border border-[#D7E6DC] text-[#6B5850] hover:bg-[#AEDDBB]/50 transition cursor-pointer"
                    aria-label="Notifikasi perpustakaan"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#6B5850] text-[#AEDDBB] text-[10px] font-bold flex items-center justify-center">
                        {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-[#D7E6DC] shadow-xl overflow-hidden z-50">
                      <div className="flex items-center justify-between px-4 py-3 bg-[#EDF6EF] border-b border-[#D7E6DC]">
                        <span className="text-xs font-bold text-[#4A3C36]">
                          Notifikasi
                        </span>
                        {unreadNotificationsCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="text-[11px] font-semibold text-[#6B5850] hover:underline cursor-pointer"
                          >
                            Tandai dibaca
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-[#D7E6DC]/70">
                        {userNotifications.length === 0 ? (
                          <p className="p-4 text-xs text-[#88766E] text-center">
                            Belum ada notifikasi.
                          </p>
                        ) : (
                          userNotifications.slice(0, 7).map((n) => (
                            <Link
                              key={n.id}
                              href={n.linkUrl || `/buku/${n.bookId}`}
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifOpen(false);
                              }}
                              className={`block px-4 py-3 hover:bg-[#EDF6EF] transition ${
                                !n.read
                                  ? n.severity === "alert"
                                    ? "bg-[#FBECE9]/75"
                                    : "bg-[#AEDDBB]/25"
                                  : ""
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs font-bold truncate ${
                                    n.severity === "alert"
                                      ? "text-[#A64438]"
                                      : "text-[#4A3C36]"
                                  }`}
                                >
                                  {n.bookTitle}
                                </span>
                                <span className="text-[10px] text-[#88766E] shrink-0">
                                  {formatShortDate(n.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-[#6B5850] mt-1 leading-relaxed">
                                {n.message}
                              </p>
                            </Link>
                          ))
                        )}
                      </div>
                      <Link
                        href={isAdmin ? "/admin?tab=notifikasi" : "/rak-saya?tab=notifikasi"}
                        onClick={() => setNotifOpen(false)}
                        className="block text-center py-2.5 text-xs font-bold text-[#6B5850] bg-[#F7FBF8] border-t border-[#D7E6DC] hover:bg-[#AEDDBB]/40 transition"
                      >
                        {isAdmin ? "Lihat di Notifikasi Admin →" : "Lihat di Rak Saya →"}
                      </Link>
                    </div>
                  )}
                </div>

                <Link
                  href={isAdmin ? "/admin" : "/rak-saya"}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white border border-[#D7E6DC] hover:border-[#6B5850]/50 transition"
                >
                  <span className="w-7 h-7 rounded-full bg-[#6B5850] text-[#AEDDBB] text-xs font-bold flex items-center justify-center">
                    {currentUser.avatarInitials}
                  </span>
                  <span className="text-xs font-bold text-[#4A3C36] max-w-28 truncate">
                    {currentUser.name}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    if (pathname.startsWith("/admin")) {
                      router.push("/");
                    }
                  }}
                  className="p-2 rounded-full border border-[#D7E6DC] bg-white text-[#6B5850] hover:bg-[#FBECE9] hover:text-[#A64438] transition cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#6B5850]/35 text-sm font-semibold text-[#6B5850] hover:bg-[#EDF6EF] transition"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-sm font-semibold hover:bg-[#4A3C36] transition"
                >
                  <UserPlus className="w-4 h-4 text-[#AEDDBB]" />
                  Daftar
                </Link>
              </div>
            )}
          </div>

          <div className="lg:hidden flex items-center gap-2">
            {currentUser && (
              <Link
                href={isAdmin ? "/admin?tab=notifikasi" : "/rak-saya?tab=notifikasi"}
                className="relative p-2 rounded-xl bg-white border border-[#D7E6DC] text-[#6B5850]"
                aria-label="Notifikasi"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#6B5850] text-[#AEDDBB] text-[9px] font-bold flex items-center justify-center">
                    {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 rounded-xl bg-white border border-[#D7E6DC] text-[#6B5850] cursor-pointer"
              aria-label="Buka atau tutup pencarian dan menu cepat"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden pb-4 pt-2 space-y-3 border-t border-[#D7E6DC]">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#88766E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul, pengarang, EISBN..."
                className="w-full pl-10 pr-16 py-2.5 rounded-full bg-white border border-[#D7E6DC] text-sm text-[#4A3C36]"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-semibold"
              >
                Cari
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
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
                    className={`flex-1 min-w-24 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border ${
                      active
                        ? "bg-[#AEDDBB] border-[#84BE96] text-[#234730]"
                        : "bg-white border-[#D7E6DC] text-[#6B5850]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {currentUser ? (
              <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#D7E6DC]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-[#6B5850] text-[#AEDDBB] text-xs font-bold flex items-center justify-center shrink-0">
                    {currentUser.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#4A3C36] truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-[#88766E] truncate">
                      {isAdmin ? "Admin Kicchiev" : `${unreadNotificationsCount} notifikasi`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    if (pathname.startsWith("/admin")) {
                      router.push("/");
                    }
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#FBECE9] text-[#A64438] text-xs font-bold"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/masuk"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 rounded-xl border border-[#6B5850]/35 text-center text-xs font-bold text-[#6B5850]"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 rounded-xl bg-[#6B5850] text-center text-xs font-bold text-[#F7FBF8]"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
