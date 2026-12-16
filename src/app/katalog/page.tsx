"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import {
  Filter,
  Headphones,
  Images,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { BookCard } from "@/components/BookCard";
import { useLibrary } from "@/context/LibraryContext";
import { searchBooksGeneral } from "@/lib/library-engine";

type AvailabilityFilter = "semua" | "tersedia" | "antre";
type FormatFilter = "semua" | "audiobook" | "pdf";
type SortOption = "populer" | "rating" | "terbaru" | "judul";

function KatalogInner({
  initialQ,
  initialCat,
  initialStatus,
  initialFormat,
}: {
  initialQ: string;
  initialCat: string;
  initialStatus: AvailabilityFilter;
  initialFormat: FormatFilter;
}) {
  const router = useRouter();
  const { books, categories, getBookAvailability, getBookRatingStats } =
    useLibrary();

  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState(initialCat);
  const [statusFilter, setStatusFilter] =
    useState<AvailabilityFilter>(initialStatus);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(initialFormat);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>("populer");

  const filteredBooks = useMemo(() => {
    let list = searchBooksGeneral(books, query);

    if (category !== "Semua") {
      list = list.filter((b) => b.category === category);
    }

    if (statusFilter === "tersedia") {
      list = list.filter((b) => getBookAvailability(b.id).availableCopies > 0);
    } else if (statusFilter === "antre") {
      list = list.filter((b) => getBookAvailability(b.id).availableCopies === 0);
    }

    if (formatFilter === "audiobook") {
      list = list.filter((b) => b.hasAudiobook);
    } else if (formatFilter === "pdf") {
      list = list.filter((b) => !b.hasAudiobook);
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
    books,
    query,
    category,
    statusFilter,
    formatFilter,
    minRating,
    sortBy,
    getBookAvailability,
    getBookRatingStats,
  ]);

  const handleResetFilters = () => {
    setQuery("");
    setCategory("Semua");
    setStatusFilter("semua");
    setFormatFilter("semua");
    setMinRating(0);
    setSortBy("populer");
    router.replace("/katalog");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3C36]">
            Katalog Kicchiev
          </h1>
          <p className="text-sm text-[#88766E] mt-1">
            Cari judul, pengarang, penerbit, EISBN, atau saring koleksi
            Audiobook.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="text-xs font-semibold text-[#234730] bg-[#AEDDBB]/55 border border-[#84BE96] px-4 py-2 rounded-full">
            <strong>{filteredBooks.length}</strong> dari {books.length} buku
          </div>
          <Link
            href="/galeri"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
          >
            <Images className="w-3.5 h-3.5 text-[#AEDDBB]" />
            Lihat Katalog Galeri →
          </Link>
        </div>
      </div>

      {/* Search + Filter Box */}
      <div className="rounded-3xl bg-white border border-[#D7E6DC] p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 relative flex items-center">
            <Search className="w-4 h-4 text-[#88766E] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul, pengarang, penerbit, EISBN..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] placeholder:text-[#88766E] focus:outline-none focus:border-[#6B5850] focus:ring-2 focus:ring-[#AEDDBB]"
              aria-label="Kata kunci pencarian buku"
            />
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#88766E] shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as AvailabilityFilter)
              }
              className="w-full py-2.5 px-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm font-medium text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
              aria-label="Filter status ketersediaan"
            >
              <option value="semua">Semua Status</option>
              <option value="tersedia">Tersedia</option>
              <option value="antre">Sedang Antre</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <Headphones className="w-4 h-4 text-[#88766E] shrink-0 hidden xl:block" />
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as FormatFilter)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm font-medium text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
              aria-label="Filter format buku"
            >
              <option value="semua">Semua Format</option>
              <option value="audiobook">Ada Audiobook</option>
              <option value="pdf">PDF Saja</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full py-2.5 px-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm font-medium text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
              aria-label="Filter rating minimum"
            >
              <option value={0}>Semua Rating</option>
              <option value={4}>Rating 4.0★+</option>
              <option value={4.5}>Rating 4.5★+</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#88766E] shrink-0 hidden xl:block" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm font-medium text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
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
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#AEDDBB] border border-[#84BE96] text-[#234730]"
                    : "bg-[#F7FBF8] border border-[#D7E6DC] text-[#6B5850] hover:bg-[#EDF6EF]"
                }`}
              >
                {cat}
              </button>
            );
          })}

          {(query ||
            category !== "Semua" ||
            statusFilter !== "semua" ||
            formatFilter !== "semua" ||
            minRating > 0) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-semibold hover:bg-[#4A3C36] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#D7E6DC] p-12 text-center space-y-3">
          <p className="font-display text-xl font-bold text-[#4A3C36]">
            Tidak ada buku yang cocok
          </p>
          <p className="text-sm text-[#88766E]">
            Coba kata kunci lain atau ubah filter format dan kategori.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-sm font-semibold hover:bg-[#4A3C36] transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Tampilkan Semua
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
  const fmt = searchParams.get("format");
  const initialFormat: FormatFilter =
    fmt === "audiobook" || fmt === "pdf" ? fmt : "semua";

  return (
    <KatalogInner
      key={searchParams.toString()}
      initialQ={initialQ}
      initialCat={initialCat}
      initialStatus={initialStatus}
      initialFormat={initialFormat}
    />
  );
}

export default function KatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat katalog...
        </div>
      }
    >
      <KatalogContent />
    </Suspense>
  );
}
