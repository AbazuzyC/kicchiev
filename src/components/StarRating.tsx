"use client";

import React from "react";
import { Star } from "lucide-react";
import { RATING_META } from "@/lib/format";
import type { RatingValue } from "@/types/library";

interface StarDisplayProps {
  rating: number;
  size?: "xs" | "sm" | "md";
  showValue?: boolean;
}

export function StarDisplay({
  rating,
  size = "sm",
  showValue = false,
}: StarDisplayProps) {
  const iconSize = {
    xs: "w-3 h-3",
    sm: "w-4 h-4",
    md: "w-5 h-5",
  }[size];

  return (
    <div className="inline-flex items-center gap-1">
      <div className="inline-flex items-center gap-0.5" aria-label={`Rating ${rating} dari 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = rating >= star - 0.25;
          return (
            <Star
              key={star}
              className={`${iconSize} ${
                filled
                  ? "fill-[#D98A2B] text-[#D98A2B]"
                  : "fill-transparent text-[#694A47]/25"
              }`}
            />
          );
        })}
      </div>
      {showValue && (
        <span className="text-xs font-semibold text-[#694A47] tabular-nums">
          {rating > 0 ? rating.toFixed(1) : "Baru"}
        </span>
      )}
    </div>
  );
}

interface StarInputProps {
  value: RatingValue;
  onChange: (val: RatingValue) => void;
}

export function StarInput({ value, onChange }: StarInputProps) {
  const meta = RATING_META[value];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {([1, 2, 3, 4, 5] as RatingValue[]).map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              className={`group inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                star === value
                  ? "bg-[#D0F8FF] border-[#96C1C5] text-[#1E5B63] shadow-xs"
                  : active
                  ? "bg-[#FFF8EF] border-[#E3CBB1] text-[#694A47]"
                  : "bg-[#FFF8EF]/60 border-[#E3CBB1] text-[#8A6A66] hover:border-[#694A47]/40"
              }`}
              aria-label={`Beri ${star} bintang - ${RATING_META[star].label}`}
            >
              <Star
                className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                  active
                    ? "fill-[#D98A2B] text-[#D98A2B]"
                    : "fill-transparent text-[#8A6A66]/50"
                }`}
              />
              <span className="text-xs font-semibold">{star}</span>
            </button>
          );
        })}
        <span className="ml-1 inline-flex items-center px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold">
          {meta.label}
        </span>
      </div>
      <p className="text-xs text-[#8A6A66] italic">{meta.prompt}</p>
    </div>
  );
}
