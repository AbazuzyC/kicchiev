"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ThumbsUp,
  Trash2,
  X,
  Calendar,
  Hash,
  Building2,
  User,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { StarDisplay } from "@/components/StarRating";
import { useLibrary } from "@/context/LibraryContext";
import { formatDateTime, getInitials } from "@/lib/format";
import { getBookById } from "@/lib/library-engine";
import type { Review } from "@/types/library";

interface ReviewDetailModalProps {
  review: Review | null;
  onClose: () => void;
}

export function ReviewDetailModal({ review, onClose }: ReviewDetailModalProps) {
  const { currentUser, toggleHelpful, deleteReview } = useLibrary();

  useEffect(() => {
    if (!review) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [review, onClose]);

  if (!review) return null;
  const book = getBookById(review.bookId);
  const hasMarkedHelpful = currentUser
    ? review.helpfulUserIds.includes(currentUser.id)
    : false;
  const isOwner = currentUser?.id === review.userId;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A3230]/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Detail Ulasan Pembaca"
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#FFF0DE] border-b border-[#E3CBB1]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold">
              Detail Ulasan Pembaca
            </span>
            <span className="text-xs text-[#8A6A66]">
              {review.rating}/5 • {review.ratingLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#694A47] hover:bg-[#694A47]/10 transition cursor-pointer"
            aria-label="Tutup detail ulasan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Reviewer header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#694A47] text-[#FFF0DE] flex items-center justify-center font-bold text-sm shadow-xs">
                {getInitials(review.userName)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-[#4A3230]">{review.userName}</p>
                  {review.verifiedBorrower && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-[11px] font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      Pernah Meminjam
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#8A6A66] flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateTime(review.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <StarDisplay rating={review.rating} size="md" showValue />
              <span className="text-xs font-semibold text-[#694A47] bg-[#F2DEC6] px-2.5 py-0.5 rounded-full">
                {review.ratingLabel}
              </span>
            </div>
          </div>

          {/* Review body */}
          <div className="rounded-2xl bg-[#FFF0DE]/70 border border-[#E3CBB1] p-5 space-y-2.5">
            <h3 className="font-display text-xl font-bold text-[#4A3230]">
              “{review.title}”
            </h3>
            <p className="text-sm sm:text-base text-[#4A3230] leading-relaxed whitespace-pre-line">
              {review.comment}
            </p>
          </div>

          {/* Book metadata card */}
          {book && (
            <div className="rounded-2xl bg-white/70 border border-[#E3CBB1] p-4 flex items-center gap-4">
              <div className="w-16 shrink-0">
                <BookCover book={book} size="sm" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#D0F8FF] text-[#1E5B63] text-[10px] font-bold">
                  {book.category}
                </span>
                <p className="font-display font-bold text-sm sm:text-base text-[#4A3230] truncate">
                  {book.title}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-[#8A6A66]">
                  <span className="inline-flex items-center gap-1 truncate">
                    <User className="w-3 h-3 shrink-0" />
                    {book.author}
                  </span>
                  <span className="inline-flex items-center gap-1 truncate">
                    <Building2 className="w-3 h-3 shrink-0" />
                    {book.publisher} ({book.year})
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-code text-[11px] sm:col-span-2">
                    <Hash className="w-3 h-3 shrink-0" />
                    EISBN: {book.eisbn}
                  </span>
                </div>
              </div>
              <Link
                href={`/buku/${book.id}`}
                onClick={onClose}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#694A47] text-[#FFF0DE] text-xs font-semibold hover:bg-[#4A3230] transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Lihat Buku
              </Link>
            </div>
          )}

          {/* Actions footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => toggleHelpful(review.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold transition cursor-pointer ${
                hasMarkedHelpful
                  ? "bg-[#D0F8FF] border-[#96C1C5] text-[#1E5B63]"
                  : "bg-[#FFF8EF] border-[#E3CBB1] text-[#694A47] hover:bg-[#F2DEC6]/60"
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              Ulasan ini membantu ({review.helpfulUserIds.length})
            </button>

            <div className="flex items-center gap-2">
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    deleteReview(review.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FCE8E4] text-[#B84A39] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Ulasan
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-[#694A47] text-[#FFF0DE] text-xs font-semibold hover:bg-[#4A3230] transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
