"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Clock,
  Headphones,
  Layers,
  MessageSquare,
  Pencil,
  Sparkles,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { StarDisplay } from "@/components/StarRating";
import { useLibrary } from "@/context/LibraryContext";
import type { Book } from "@/types/library";

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  const router = useRouter();
  const {
    currentUser,
    isAdmin,
    getBookAvailability,
    getBookRatingStats,
    getUserBookStatus,
    borrowBook,
    joinQueue,
  } = useLibrary();

  const availability = getBookAvailability(book.id);
  const ratingStats = getBookRatingStats(book.id);
  const userStatus = getUserBookStatus(book.id);

  const handleQuickAction = (e: React.MouseEvent) => {
    e.preventDefault();
    if (userStatus.kind === "active_loan") {
      router.push(`/baca/${book.id}`);
      return;
    }
    if (!currentUser) {
      router.push(`/masuk?next=/buku/${book.id}`);
      return;
    }
    if (userStatus.kind === "queued") {
      router.push(`/buku/${book.id}`);
      return;
    }
    if (availability.availableCopies > 0) {
      borrowBook(book.id);
    } else {
      joinQueue(book.id);
    }
  };

  return (
    <article className="group flex flex-col rounded-2xl bg-white border border-[#D7E6DC] shadow-xs hover:shadow-md hover:border-[#6B5850]/45 transition-all overflow-hidden">
      <Link href={`/buku/${book.id}`} className="block p-3.5 pb-0">
        <div className="relative">
          <BookCover
            book={book}
            size="md"
            className="transition-transform duration-300 group-hover:-translate-y-1"
          />

          {book.hasAudiobook && (
            <span
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-[10px] font-bold shadow-xs"
              title="Tersedia versi Audiobook"
            >
              <Headphones className="w-3 h-3" />
              Audio
            </span>
          )}

          {/* Category & availability pills */}
          <div className="mt-2.5 flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EDF6EF] border border-[#D7E6DC] text-[#234730] text-[11px] font-semibold truncate max-w-[54%]">
              {book.category.split("&")[0].trim()}
            </span>

            {availability.availableCopies > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-[11px] font-bold font-mono-code">
                <Layers className="w-3 h-3" />
                {availability.availableCopies}/{availability.totalCopies}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FBECE9] border border-[#E5B5AE] text-[#A64438] text-[11px] font-bold font-mono-code">
                <Clock className="w-3 h-3" />
                Antre ({availability.queueCount})
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="flex-1 flex flex-col justify-between p-4 pt-3 gap-3">
        <div>
          <Link href={`/buku/${book.id}`} className="block">
            <h3 className="font-display font-bold text-base text-[#4A3C36] group-hover:text-[#6B5850] leading-snug line-clamp-2">
              {book.title}
            </h3>
          </Link>
          <p className="text-xs text-[#88766E] mt-1 truncate">
            {book.author} • {book.year}
          </p>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <StarDisplay rating={ratingStats.average} size="xs" showValue />
            <Link
              href={`/buku/${book.id}#ulasan`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B5850] hover:underline"
            >
              <MessageSquare className="w-3 h-3" />
              {ratingStats.count} ulasan
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[#D7E6DC]/80">
          {isAdmin ? (
            <Link
              href={`/admin?tab=buku&edit=${book.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-semibold hover:bg-[#4A3C36] transition"
            >
              <Pencil className="w-3.5 h-3.5 text-[#AEDDBB]" />
              Edit Buku
            </Link>
          ) : userStatus.kind === "active_loan" ? (
            <button
              type="button"
              onClick={handleQuickAction}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold hover:brightness-95 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {book.hasAudiobook ? "Baca / Dengar" : "Baca PDF"}
            </button>
          ) : userStatus.kind === "queued" ? (
            <Link
              href={`/buku/${book.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EDF6EF] border border-[#D7E6DC] text-[#6B5850] text-xs font-bold hover:bg-[#AEDDBB]/40 transition"
            >
              <Clock className="w-3.5 h-3.5" />
              Antrean #{userStatus.queuePosition}
            </Link>
          ) : availability.availableCopies > 0 ? (
            <button
              type="button"
              onClick={handleQuickAction}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-semibold hover:bg-[#4A3C36] transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#AEDDBB]" />
              Pinjam
            </button>
          ) : (
            <button
              type="button"
              onClick={handleQuickAction}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7FBF8] border border-[#6B5850]/35 text-[#6B5850] text-xs font-bold hover:bg-[#AEDDBB] hover:border-[#84BE96] hover:text-[#234730] transition cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              Antre
            </button>
          )}

          <Link
            href={`/buku/${book.id}`}
            className="px-3 py-2 rounded-xl border border-[#D7E6DC] text-xs font-semibold text-[#6B5850] hover:bg-[#EDF6EF] transition"
          >
            Detail
          </Link>
        </div>
      </div>
    </article>
  );
}
