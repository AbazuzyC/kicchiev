"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { BookCard } from "@/components/BookCard";
import { useLibrary } from "@/context/LibraryContext";
import { BOOKS_CATALOG, CATEGORIES } from "@/data/seed";
import { searchBooksGeneral } from "@/lib/library-engine";

type AvailabilityFilter = "semua" | "tersedia" | "antre";
type SortOption = "populer" | "rating" | "terbaru" | "judul";

function KatalogInner({
  initialQ,
  initialCat,
  initialStatus,
}: {
  initialQ: string;
  initialCat: string;
  initialStatus: AvailabilityFilter;
}) {
  const router = useRouter();
  const { getBookAvailability, getBookRatingStats } = useLibrary();

  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState(initialCat);
  const [statusFilter, setStatusFilter] =
    useState<AvailabilityFilter>(initialStatus);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>("populer");

  const filteredBooks = useMemo(() => {
    let list = searchBooksGeneral(BOOKS_CATALOG, query);

    if (category !== "Semua") {
      list = list.filter((b) => b.category === category);
    }

    if (statusFilter === "tersedia") {
      list = list.filter((b) => getBookAvailability(b.id).availableCopies > 0);
    } else if (statusFilter === "antre") {
      list = list.filter((b) => getBookAvailability(b.id).availableCopies === 0);
    }

    if (minRating > 0) {
      list = list.filter((b) => getBookRatingStats(b.id).average >= minRating);
    }

    return [...list].sort((a, b) => {
      if (sortBy === "rating") {
        return getBookRatingStats(b.id).average - getBookRatingStats(a.id).average;
      }
      if (sortBy === "terbaru") {
        return b.year - a.year;
      }
      if (sortBy === "judul") {
        return a.title.localeCompare(b.title, "id");
      }
      // populer: active loans + queue + reviews count
      const scoreA =
        getBookAvailability(a.id).activeCount +
        getBookAvailability(a.id).queueCount * 2 +
        getBookRatingStats(a.id).count;
      const scoreB =
        getBookAvailability(b.id).activeCount +
        getBookAvailability(b.id).queueCount * 2 +
        getBookRatingStats(b.id).count;
      return scoreB - scoreA;
    });
  }, [
    query,
    category,
    statusFilter,
    minRating,
    sortBy,
    getBookAvailability,
    getBookRatingStats,
  ]);

  const handleResetFilters = () => {
    setQuery("");
    setCategory("Semua");
    setStatusFilter("semua");
    setMinRating(0);
    setSortBy("populer");
    router.replace("/katalog");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold mb-2">
            Katalog Perpustakaan Digital
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3230]">
            Jelajahi Semua Koleksi Buku
          </h1>
          <p className="text-sm text-[#8A6A66] mt-1">
            Cari berdasarkan judul, pengarang, penerbit, tahun terbit, kategori,
            atau nomor EISBN.
          </p>
        </div>

        <div className="text-xs font-semibold text-[#694A47] bg-[#FFF8EF] border border-[#E3CBB1] px-4 py-2 rounded-full self-start md:self-auto">
          Menampilkan <strong>{filteredBooks.length}</strong> dari{" "}
          {BOOKS_CATALOG.length} buku
        </div>
      </div>

      {/* Search + Filter Box */}
      <div className="rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* General search */}
          <div className="lg:col-span-5 relative flex items-center">
            <Search className="w-4 h-4 text-[#8A6A66] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul, pengarang, penerbit, EISBN..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] placeholder:text-[#8A6A66] focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
              aria-label="Kata kunci pencarian buku"
            />
          </div>

          {/* Status */}
          <div className="lg:col-span-3 flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#8A6A66] shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as AvailabilityFilter)
              }
              className="w-full py-2.5 px-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm font-medium text-[#4A3230] focus:outline-none focus:border-[#694A47]"
              aria-label="Filter status ketersediaan"
            >
              <option value="semua">Semua Ketersediaan</option>
              <option value="tersedia">Tersedia Sekarang</option>
              <option value="antre">Sedang Antre (0 Tersedia)</option>
            </select>
          </div>

          {/* Min Rating */}
          <div className="lg:col-span-2">
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full py-2.5 px-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm font-medium text-[#4A3230] focus:outline-none focus:border-[#694A47]"
              aria-label="Filter rating minimum"
            >
              <option value={0}>Semua Rating</option>
              <option value={4}>Rating 4.0★+</option>
              <option value={4.5}>Rating 4.5★+</option>
            </select>
          </div>

          {/* Sort */}
          <div className="lg:col-span-2 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#8A6A66] shrink-0 hidden xl:block" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm font-medium text-[#4A3230] focus:outline-none focus:border-[#694A47]"
              aria-label="Urutkan buku"
            >
              <option value="populer">Paling Populer</option>
              <option value="rating">Rating Tertinggi</option>
              <option value="terbaru">Tahun Terbaru</option>
              <option value="judul">Judul A–Z</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63]"
                    : "bg-[#FFF0DE] border border-[#E3CBB1] text-[#694A47] hover:bg-[#F2DEC6]"
                }`}
              >
                {cat}
              </button>
            );
          })}

          {(query ||
            category !== "Semua" ||
            statusFilter !== "semua" ||
            minRating > 0) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#694A47] text-[#FFF0DE] text-xs font-semibold hover:bg-[#4A3230] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-12 text-center space-y-3">
          <p className="font-display text-xl font-bold text-[#4A3230]">
            Tidak ada buku yang cocok dengan pencarian Anda
          </p>
          <p className="text-sm text-[#8A6A66]">
            Coba kata kunci lain seperti nama pengarang, kategori, atau EISBN.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#694A47] text-[#FFF0DE] text-sm font-semibold hover:bg-[#4A3230] transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Tampilkan Semua Koleksi
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}

function KatalogContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const initialCat = searchParams.get("kategori") || "Semua";
  const st = searchParams.get("status");
  const initialStatus: AvailabilityFilter =
    st === "tersedia" || st === "antre" ? st : "semua";

  return (
    <KatalogInner
      key={searchParams.toString()}
      initialQ={initialQ}
      initialCat={initialCat}
      initialStatus={initialStatus}
    />
  );
}

export default function KatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-[#8A6A66]">
          Memuat katalog buku...
        </div>
      }
    >
      <KatalogContent />
    </Suspense>
  );
}
