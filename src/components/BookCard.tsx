"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Clock, Layers, MessageSquare, Sparkles } from "lucide-react";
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
    <article className="group flex flex-col rounded-2xl bg-[#FFF8EF] border border-[#E3CBB1] shadow-xs hover:shadow-md hover:border-[#694A47]/45 transition-all overflow-hidden">
      <Link href={`/buku/${book.id}`} className="block p-3.5 pb-0">
        <div className="relative">
          <BookCover
            book={book}
            size="md"
            className="transition-transform duration-300 group-hover:-translate-y-1"
          />
          {/* Top-right availability pill */}
          <div className="mt-2.5 flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-[11px] font-bold truncate max-w-[58%]">
              {book.category.split("&")[0].trim()}
            </span>

            {availability.availableCopies > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-[11px] font-bold font-mono-code">
                <Layers className="w-3 h-3" />
                {availability.availableCopies}/{availability.totalCopies} Tersedia
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FCE8E4] border border-[#E0A79E] text-[#B84A39] text-[11px] font-bold font-mono-code">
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
            <h3 className="font-display font-bold text-base text-[#4A3230] group-hover:text-[#694A47] leading-snug line-clamp-2">
              {book.title}
            </h3>
          </Link>
          <p className="text-xs text-[#8A6A66] mt-1 truncate">
            {book.author} • {book.year}
          </p>

          {/* Rating + clickable ulasan link */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <StarDisplay rating={ratingStats.average} size="xs" showValue />
            <Link
              href={`/buku/${book.id}#ulasan`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#694A47] hover:underline"
            >
              <MessageSquare className="w-3 h-3" />
              {ratingStats.count} ulasan
            </Link>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex items-center gap-2 pt-2 border-t border-[#E3CBB1]/70">
          {userStatus.kind === "active_loan" ? (
            <button
              type="button"
              onClick={handleQuickAction}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold hover:brightness-95 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Baca PDF
            </button>
          ) : userStatus.kind === "queued" ? (
            <Link
              href={`/buku/${book.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2DEC6] text-[#694A47] text-xs font-bold hover:bg-[#E3CBB1] transition"
            >
              <Clock className="w-3.5 h-3.5" />
              Antrean #{userStatus.queuePosition}
            </Link>
          ) : availability.availableCopies > 0 ? (
            <button
              type="button"
              onClick={handleQuickAction}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#694A47] text-[#FFF0DE] text-xs font-semibold hover:bg-[#4A3230] transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D0F8FF]" />
              {currentUser ? "Pinjam 7 Hari" : "Pinjam Buku"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleQuickAction}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFF0DE] border border-[#694A47]/35 text-[#694A47] text-xs font-bold hover:bg-[#D0F8FF] hover:border-[#96C1C5] hover:text-[#1E5B63] transition cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              Masuk Antrean
            </button>
          )}

          <Link
            href={`/buku/${book.id}`}
            className="px-3 py-2 rounded-xl border border-[#E3CBB1] text-xs font-semibold text-[#694A47] hover:bg-[#F2DEC6]/60 transition"
          >
            Detail
          </Link>
        </div>
      </div>
    </article>
  );
}
