"use client";

import React, { useState } from "react";
import { useMediaUrl } from "@/lib/use-media-url";
import type { Book, CoverPattern } from "@/types/library";

interface BookCoverProps {
  book: Book;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function CoverMotif({
  pattern,
  accent,
}: {
  pattern: CoverPattern;
  accent: string;
}) {
  switch (pattern) {
    case "wave":
      return (
        <svg
          viewBox="0 0 180 110"
          className="w-full h-full opacity-35"
          aria-hidden="true"
        >
          <path
            d="M0 30 Q45 5 90 30 T180 30"
            fill="none"
            stroke={accent}
            strokeWidth="3"
          />
          <path
            d="M0 55 Q45 30 90 55 T180 55"
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
          />
          <path
            d="M0 80 Q45 55 90 80 T180 80"
            fill="none"
            stroke={accent}
            strokeWidth="2"
          />
          <circle cx="138" cy="24" r="14" fill={accent} opacity="0.45" />
        </svg>
      );
    case "grid":
      return (
        <svg
          viewBox="0 0 180 110"
          className="w-full h-full opacity-35"
          aria-hidden="true"
        >
          <rect
            x="14"
            y="14"
            width="42"
            height="42"
            rx="6"
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
          />
          <rect
            x="66"
            y="14"
            width="42"
            height="42"
            rx="6"
            fill={accent}
            opacity="0.3"
          />
          <rect
            x="118"
            y="14"
            width="42"
            height="42"
            rx="6"
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
          />
          <rect
            x="14"
            y="66"
            width="94"
            height="28"
            rx="6"
            fill="none"
            stroke={accent}
            strokeWidth="2"
          />
          <circle cx="139" cy="80" r="14" fill={accent} opacity="0.5" />
        </svg>
      );
    case "celestial":
      return (
        <svg
          viewBox="0 0 180 110"
          className="w-full h-full opacity-40"
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="55"
            r="36"
            fill="none"
            stroke={accent}
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <circle cx="90" cy="55" r="16" fill={accent} opacity="0.35" />
          <path
            d="M90 8 L94 24 L110 28 L94 32 L90 48 L86 32 L70 28 L86 24 Z"
            fill={accent}
          />
          <circle cx="32" cy="30" r="3" fill={accent} />
          <circle cx="148" cy="78" r="4" fill={accent} />
          <circle cx="38" cy="84" r="2.5" fill={accent} />
        </svg>
      );
    case "botanical":
      return (
        <svg
          viewBox="0 0 180 110"
          className="w-full h-full opacity-40"
          aria-hidden="true"
        >
          <path
            d="M90 100 C90 60 90 35 90 14"
            stroke={accent}
            strokeWidth="2.5"
            fill="none"
          />
          <path
            d="M90 74 C64 70 50 54 52 38 C70 40 84 54 90 74 Z"
            fill={accent}
            opacity="0.4"
          />
          <path
            d="M90 58 C116 54 130 38 128 22 C110 24 96 38 90 58 Z"
            fill={accent}
            opacity="0.6"
          />
          <circle cx="90" cy="14" r="6" fill={accent} />
        </svg>
      );
    case "arch":
      return (
        <svg
          viewBox="0 0 180 110"
          className="w-full h-full opacity-40"
          aria-hidden="true"
        >
          <path
            d="M36 104 L36 52 A54 54 0 0 1 144 52 L144 104"
            fill="none"
            stroke={accent}
            strokeWidth="3"
          />
          <path
            d="M58 104 L58 56 A32 32 0 0 1 122 56 L122 104"
            fill={accent}
            opacity="0.25"
          />
          <line
            x1="20"
            y1="104"
            x2="160"
            y2="104"
            stroke={accent}
            strokeWidth="2"
          />
        </svg>
      );
    case "geometric":
    default:
      return (
        <svg
          viewBox="0 0 180 110"
          className="w-full h-full opacity-40"
          aria-hidden="true"
        >
          <polygon
            points="90,12 140,94 40,94"
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
          />
          <circle cx="90" cy="64" r="18" fill={accent} opacity="0.4" />
          <line
            x1="24"
            y1="34"
            x2="64"
            y2="34"
            stroke={accent}
            strokeWidth="2"
          />
          <line
            x1="116"
            y1="34"
            x2="156"
            y2="34"
            stroke={accent}
            strokeWidth="2"
          />
        </svg>
      );
  }
}

export function BookCover({ book, size = "md", className = "" }: BookCoverProps) {
  const { bg, accent, ink, pattern } = book.coverTheme;
  const resolvedCover = useMediaUrl(book.coverImage);
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);

  const roundedClass = {
    sm: "rounded-lg",
    md: "rounded-xl",
    lg: "rounded-2xl",
  }[size];

  if (resolvedCover && erroredSrc !== resolvedCover) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden select-none shadow-md border border-[#6B5850]/20 bg-[#EDF6EF] ${roundedClass} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedCover}
          alt={`Sampul ${book.title}`}
          onError={() => setErroredSrc(resolvedCover)}
          className="w-full h-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-white/10 to-transparent"
          aria-hidden="true"
        />
      </div>
    );
  }

  const sizeClasses = {
    sm: "p-3 rounded-lg",
    md: "p-4 rounded-xl",
    lg: "p-6 rounded-2xl",
  }[size];

  const titleClasses = {
    sm: "text-xs leading-snug line-clamp-3",
    md: "text-base leading-tight line-clamp-3",
    lg: "text-xl sm:text-2xl leading-tight",
  }[size];

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden select-none shadow-md border border-[#6B5850]/20 flex flex-col justify-between ${sizeClasses} ${className}`}
      style={{ backgroundColor: bg, color: ink }}
    >
      {/* Left book spine highlight */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-white/10 to-transparent"
        aria-hidden="true"
      />

      {/* Top row */}
      <div className="relative z-10 pl-1.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-block px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wider uppercase"
            style={{ backgroundColor: accent, color: "#234730" }}
          >
            {size === "sm" ? book.year : book.category.split("&")[0].trim()}
          </span>
          {size === "lg" && (
            <span className="font-mono-code text-[10px] opacity-80">
              {book.year}
            </span>
          )}
        </div>

        <h3 className={`font-display font-bold mt-2.5 ${titleClasses}`}>
          {book.title}
        </h3>
        {size === "lg" && (
          <p className="mt-1.5 text-xs opacity-80 line-clamp-2 leading-relaxed">
            {book.subtitle}
          </p>
        )}
      </div>

      {/* Center geometric motif */}
      <div className="relative z-0 my-auto h-20 sm:h-24 flex items-center justify-center">
        <CoverMotif pattern={pattern} accent={accent} />
      </div>

      {/* Bottom author & publisher strip */}
      <div className="relative z-10 pl-1.5 pt-2 border-t border-white/15">
        <p
          className={`font-semibold truncate ${
            size === "sm" ? "text-[10px]" : "text-xs"
          }`}
        >
          {book.author}
        </p>
        {size !== "sm" && (
          <p className="text-[10px] opacity-75 truncate mt-0.5">
            {book.publisher}
          </p>
        )}
      </div>
    </div>
  );
}
