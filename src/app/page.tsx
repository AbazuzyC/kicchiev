"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  MessageSquare,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { BookCard } from "@/components/BookCard";
import { BookCover } from "@/components/BookCover";
import { ReviewDetailModal } from "@/components/ReviewDetailModal";
import { StarDisplay } from "@/components/StarRating";
import { useLibrary } from "@/context/LibraryContext";
import { BOOKS_CATALOG, CATEGORIES } from "@/data/seed";
import { formatShortDate, getInitials } from "@/lib/format";
import { getBookById } from "@/lib/library-engine";
import type { Review } from "@/types/library";

export default function HomePage() {
  const router = useRouter();
  const { state, getBookAvailability } = useLibrary();
  const [heroSearch, setHeroSearch] = useState("");
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  const featuredBooks = useMemo(
    () => BOOKS_CATALOG.filter((b) => b.featured).slice(0, 3),
    []
  );

  const availableHighlight = useMemo(() => {
    return BOOKS_CATALOG.filter(
      (b) => getBookAvailability(b.id).availableCopies > 0
    ).slice(0, 4);
  }, [getBookAvailability]);

  const queuedBooks = useMemo(() => {
    return BOOKS_CATALOG.filter(
      (b) => getBookAvailability(b.id).availableCopies === 0
    ).slice(0, 4);
  }, [getBookAvailability]);

  const totalCopiesCount = useMemo(
    () => BOOKS_CATALOG.reduce((sum, b) => sum + b.totalCopies, 0),
    []
  );

  const latestReviews = useMemo(
    () => [...state.reviews].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6),
    [state.reviews]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    router.push(q ? `/katalog?q=${encodeURIComponent(q)}` : "/katalog");
  };

  return (
    <div className="pb-12">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-paper-dots border-b border-[#E3CBB1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                Perpustakaan Digital Online • Terinspirasi iPusnas
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold text-[#4A3230] leading-[1.12] tracking-tight">
                Pinjam Buku Digital,{" "}
                <span className="inline-block px-2.5 py-0.5 rounded-2xl bg-[#D0F8FF] text-[#1E5B63] border border-[#96C1C5]">
                  Antre Adil
                </span>
                , Baca Langsung di PDF Reader.
              </h1>

              <p className="text-base sm:text-lg text-[#694A47] leading-relaxed max-w-2xl">
                Jelajahi {BOOKS_CATALOG.length} judul pilihan dengan lisensi
                multi-eksemplar. Setiap peminjaman aktif selama{" "}
                <strong className="text-[#4A3230]">7 hari penuh</strong>, dan
                pembaca berikutnya otomatis di-ACC saat eksemplar tersedia.
              </p>

              {/* Prominent General Search */}
              <form
                onSubmit={handleHeroSearch}
                className="max-w-xl rounded-2xl bg-[#FFF8EF] border-2 border-[#694A47]/25 p-2 shadow-md flex flex-col sm:flex-row gap-2"
              >
                <div className="relative flex-1 flex items-center">
                  <Search className="w-5 h-5 text-[#8A6A66] absolute left-3.5 pointer-events-none" />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Cari judul buku, pengarang, penerbit, atau EISBN..."
                    className="w-full pl-11 pr-4 py-2.5 bg-transparent text-sm sm:text-base text-[#4A3230] placeholder:text-[#8A6A66] focus:outline-none"
                    aria-label="Pencarian umum katalog buku"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#694A47] text-[#FFF0DE] text-sm font-bold hover:bg-[#4A3230] transition cursor-pointer shrink-0"
                >
                  Cari Koleksi
                </button>
              </form>

              {/* Quick metrics */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1]">
                  <BookOpen className="w-4 h-4 text-[#694A47]" />
                  <span className="text-xs font-bold text-[#4A3230]">
                    {BOOKS_CATALOG.length} Judul Dummy
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1]">
                  <Layers className="w-4 h-4 text-[#694A47]" />
                  <span className="text-xs font-bold text-[#4A3230]">
                    {totalCopiesCount} Eksemplar Multi-Copy
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#D0F8FF] border border-[#96C1C5]">
                  <CalendarClock className="w-4 h-4 text-[#1E5B63]" />
                  <span className="text-xs font-bold text-[#1E5B63]">
                    Durasi Pinjam 7 Hari
                  </span>
                </div>
              </div>
            </div>

            {/* Right overlapping featured covers */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="relative w-full max-w-md h-80 sm:h-96 flex items-center justify-center">
                <div className="absolute inset-6 rounded-full bg-[#D0F8FF]/70 blur-2xl" />
                {featuredBooks[2] && (
                  <Link
                    href={`/buku/${featuredBooks[2].id}`}
                    className="absolute right-2 sm:right-4 top-8 w-40 sm:w-44 rotate-6 hover:rotate-3 hover:z-30 transition-all duration-300"
                  >
                    <BookCover book={featuredBooks[2]} size="md" />
                  </Link>
                )}
                {featuredBooks[1] && (
                  <Link
                    href={`/buku/${featuredBooks[1].id}`}
                    className="absolute left-2 sm:left-4 top-10 w-40 sm:w-44 -rotate-6 hover:-rotate-3 hover:z-30 transition-all duration-300"
                  >
                    <BookCover book={featuredBooks[1]} size="md" />
                  </Link>
                )}
                {featuredBooks[0] && (
                  <Link
                    href={`/buku/${featuredBooks[0].id}`}
                    className="relative z-20 w-46 sm:w-52 hover:-translate-y-2 transition-all duration-300 shadow-2xl rounded-xl"
                  >
                    <BookCover book={featuredBooks[0]} size="md" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY CHIPS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              href={
                category === "Semua"
                  ? "/katalog"
                  : `/katalog?kategori=${encodeURIComponent(category)}`
              }
              className="shrink-0 px-4 py-2 rounded-full bg-[#FFF8EF] border border-[#E3CBB1] text-xs sm:text-sm font-semibold text-[#694A47] hover:bg-[#D0F8FF] hover:border-[#96C1C5] hover:text-[#1E5B63] transition"
            >
              {category}
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 1: KOLEKSI TERSEDIA UNTUK DIPINJAM */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold mb-2">
              Siap Dipinjam Langsung
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A3230]">
              Koleksi Pilihan & Tersedia
            </h2>
          </div>
          <Link
            href="/katalog?status=tersedia"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#694A47] hover:underline"
          >
            Lihat semua yang tersedia
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {availableHighlight.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      {/* SECTION 2: SEDANG BANYAK DIANTREKAN */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCE8E4] border border-[#E0A79E] text-[#B84A39] text-xs font-bold mb-2">
                <Clock className="w-3.5 h-3.5" />
                Sistem Antrean FIFO Aktif
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A3230]">
                Sedang Banyak Diantrekan
              </h2>
              <p className="text-sm text-[#8A6A66] mt-1">
                Seluruh eksemplar sedang dipinjam pembaca lain. Masuk antrean
                untuk mendapat akses PDF otomatis saat ada copy yang kembali.
              </p>
            </div>
            <Link
              href="/katalog?status=antre"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#694A47] hover:underline"
            >
              Lihat semua antrean
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {queuedBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: ULASAN TERBARU PEMBACA (CLICKABLE FOR MODAL) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold mb-2">
              <MessageSquare className="w-3.5 h-3.5" />
              Klik Kartu Ulasan untuk Detail Lengkap
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A3230]">
              Ulasan Terbaru Pembaca
            </h2>
          </div>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#694A47] hover:underline"
          >
            Jelajahi & beri ulasan
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {latestReviews.map((review) => {
            const book = getBookById(review.bookId);
            return (
              <button
                key={review.id}
                type="button"
                onClick={() => setSelectedReview(review)}
                className="text-left rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1] p-5 hover:border-[#694A47] hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-[#694A47] text-[#D0F8FF] text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(review.userName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#4A3230] truncate">
                          {review.userName}
                        </p>
                        <p className="text-[11px] text-[#8A6A66]">
                          {formatShortDate(review.createdAt)}
                        </p>
                      </div>
                    </div>
                    <StarDisplay rating={review.rating} size="xs" showValue />
                  </div>

                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#D0F8FF] text-[#1E5B63] text-[10px] font-bold mb-1.5">
                      {review.ratingLabel}
                    </span>
                    <h3 className="font-display font-bold text-base text-[#4A3230] group-hover:text-[#694A47] line-clamp-1">
                      “{review.title}”
                    </h3>
                    <p className="text-xs sm:text-sm text-[#694A47] mt-1 line-clamp-3 leading-relaxed">
                      {review.comment}
                    </p>
                  </div>
                </div>

                {book && (
                  <div className="pt-3 border-t border-[#E3CBB1]/80 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#4A3230] truncate">
                      {book.title}
                    </span>
                    <span className="shrink-0 font-bold text-[#1E5B63] bg-[#D0F8FF] px-2 py-0.5 rounded-full text-[10px]">
                      Pencet detail →
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: CARA KERJA PERPUSTAKAAN */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="rounded-3xl bg-[#694A47] text-[#FFF0DE] p-7 sm:p-10">
          <div className="max-w-2xl mb-8">
            <span className="inline-block px-3 py-1 rounded-full bg-[#D0F8FF] text-[#1E5B63] text-xs font-bold mb-3">
              Alur Membaca di Pustaka Kicchiev
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Bagaimana Sistem Multi-Copy & Antrean Bekerja?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-[#FFF0DE]/10 border border-[#FFF0DE]/15 p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#D0F8FF] text-[#1E5B63] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg">
                1. Pinjam atau Masuk Antrean
              </h3>
              <p className="text-sm text-[#FFF0DE]/80 leading-relaxed">
                Setiap judul memiliki beberapa eksemplar (1–5 copy). Jika masih
                ada copy kosong, Anda langsung mendapat akses; jika penuh,
                Anda masuk antrean berurutan.
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFF0DE]/10 border border-[#FFF0DE]/15 p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#D0F8FF] text-[#1E5B63] flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg">
                2. Di-ACC & Baca di PDF Reader
              </h3>
              <p className="text-sm text-[#FFF0DE]/80 leading-relaxed">
                Begitu peminjam sebelumnya selesai atau masa pinjam habis,
                antrean teratas otomatis di-ACC dan buku langsung bisa dibuka
                dengan PDF Reader bawaan.
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFF0DE]/10 border border-[#FFF0DE]/15 p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#D0F8FF] text-[#1E5B63] flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg">
                3. Masa Pinjam 7 Hari & Ulasan
              </h3>
              <p className="text-sm text-[#FFF0DE]/80 leading-relaxed">
                Setelah tepat seminggu (7 hari), akses PDF otomatis dicabut
                agar eksemplar kembali bergilir. Anda juga bisa memberi rating
                dan ulasan kapan saja.
              </p>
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
