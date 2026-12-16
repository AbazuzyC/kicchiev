"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Headphones, Images, Map as MapIcon, MessageCircleQuestion, Search } from "lucide-react";
import { BookCard } from "@/components/BookCard";
import { ReviewDetailModal } from "@/components/ReviewDetailModal";
import { StarDisplay } from "@/components/StarRating";
import { useLibrary } from "@/context/LibraryContext";
import { formatShortDate, getInitials } from "@/lib/format";
import type { Review } from "@/types/library";

export default function HomePage() {
  const router = useRouter();
  const { books, categories, state, getBookAvailability, getBookById } =
    useLibrary();
  const [heroSearch, setHeroSearch] = useState("");
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  const availableHighlight = useMemo(
    () =>
      books
        .filter((b) => getBookAvailability(b.id).availableCopies > 0)
        .slice(0, 4),
    [books, getBookAvailability]
  );

  const queuedBooks = useMemo(
    () =>
      books
        .filter((b) => getBookAvailability(b.id).availableCopies === 0)
        .slice(0, 4),
    [books, getBookAvailability]
  );

  const latestReviews = useMemo(
    () => [...state.reviews].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3),
    [state.reviews]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    router.push(q ? `/katalog?q=${encodeURIComponent(q)}` : "/katalog");
  };

  return (
    <div className="pb-12">
      {/* MINIMALIST HERO */}
      <section className="bg-choco-dots border-b border-[#D7E6DC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 text-center space-y-5">
          <div className="space-y-1.5">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#4A3C36] tracking-tight">
              Kicchiev
            </h1>
            <p className="text-sm sm:text-base text-[#88766E]">
              Katalog Perpustakaan Digital
            </p>
          </div>

          <form
            onSubmit={handleHeroSearch}
            className="max-w-xl mx-auto rounded-full bg-white border border-[#D7E6DC] p-1.5 shadow-sm flex items-center gap-2 focus-within:border-[#6B5850] focus-within:ring-2 focus-within:ring-[#AEDDBB]"
          >
            <Search className="w-4 h-4 text-[#88766E] ml-3 shrink-0" />
            <input
              type="search"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Cari judul, pengarang, penerbit, EISBN..."
              className="flex-1 py-2 bg-transparent text-sm text-[#4A3C36] placeholder:text-[#88766E] focus:outline-none"
              aria-label="Pencarian umum katalog buku"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs sm:text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer shrink-0"
            >
              Cari
            </button>
          </form>

          {/* Compact category & Audiobook quick chips */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              href="/katalog?format=audiobook"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold hover:brightness-95 transition"
            >
              <Headphones className="w-3.5 h-3.5" />
              Audiobook
            </Link>
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat}
                href={
                  cat === "Semua"
                    ? "/katalog"
                    : `/katalog?kategori=${encodeURIComponent(cat)}`
                }
                className="px-3.5 py-1.5 rounded-full bg-white border border-[#D7E6DC] text-xs font-semibold text-[#6B5850] hover:bg-[#EDF6EF] transition"
              >
                {cat}
              </Link>
            ))}
          </div>

          {/* New feature quick entry pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              href="/galeri"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D7E6DC] text-xs font-bold text-[#4A3C36] hover:border-[#6B5850] hover:bg-[#EDF6EF] transition shadow-xs"
            >
              <Images className="w-3.5 h-3.5 text-[#6B5850]" />
              Katalog Galeri Foto & Citra
            </Link>
            <Link
              href="/peta-3d"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D7E6DC] text-xs font-bold text-[#4A3C36] hover:border-[#6B5850] hover:bg-[#EDF6EF] transition shadow-xs"
            >
              <MapIcon className="w-3.5 h-3.5 text-[#385742]" />
              Jelajah Perpustakaan 3D
            </Link>
            <Link
              href="/tanya-pustakawan"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition shadow-xs"
            >
              <MessageCircleQuestion className="w-3.5 h-3.5 text-[#AEDDBB]" />
              Tanya Pustakawan
            </Link>
          </div>
        </div>
      </section>

      {/* TERSEDIA SEKARANG */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-2xl font-bold text-[#4A3C36]">
            Tersedia Sekarang
          </h2>
          <Link
            href="/katalog?status=tersedia"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#6B5850] hover:underline"
          >
            Lihat semua
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {availableHighlight.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      {/* SEDANG DIANTREKAN */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-2xl font-bold text-[#4A3C36]">
            Sedang Diantrekan
          </h2>
          <Link
            href="/katalog?status=antre"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#6B5850] hover:underline"
          >
            Lihat semua
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {queuedBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      {/* ULASAN TERBARU */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-2xl font-bold text-[#4A3C36]">
            Ulasan Terbaru
          </h2>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#6B5850] hover:underline"
          >
            Semua koleksi
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {latestReviews.map((review) => {
            const book = getBookById(review.bookId);
            return (
              <button
                key={review.id}
                type="button"
                onClick={() => setSelectedReview(review)}
                className="text-left rounded-2xl bg-white border border-[#D7E6DC] p-5 hover:border-[#6B5850] hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-[#6B5850] text-[#AEDDBB] text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(review.userName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#4A3C36] truncate">
                          {review.userName}
                        </p>
                        <p className="text-[11px] text-[#88766E]">
                          {formatShortDate(review.createdAt)}
                        </p>
                      </div>
                    </div>
                    <StarDisplay rating={review.rating} size="xs" showValue />
                  </div>

                  <h3 className="font-display font-bold text-sm text-[#4A3C36] line-clamp-1">
                    “{review.title}”
                  </h3>
                  <p className="text-xs text-[#6B5850] line-clamp-2 leading-relaxed">
                    {review.comment}
                  </p>
                </div>

                {book && (
                  <div className="pt-2.5 border-t border-[#D7E6DC]/80 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#4A3C36] truncate">
                      {book.title}
                    </span>
                    <span className="shrink-0 font-bold text-[#234730] bg-[#AEDDBB] px-2 py-0.5 rounded-full text-[10px]">
                      Detail
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <ReviewDetailModal
        review={selectedReview}
        onClose={() => setSelectedReview(null)}
      />
    </div>
  );
}
