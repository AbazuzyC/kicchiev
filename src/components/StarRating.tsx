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
                  ? "fill-[#C98A2E] text-[#C98A2E]"
                  : "fill-transparent text-[#6B5850]/25"
              }`}
            />
          );
        })}
      </div>
      {showValue && (
        <span className="text-xs font-semibold text-[#6B5850] tabular-nums">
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
                  ? "bg-[#AEDDBB] border-[#84BE96] text-[#234730] shadow-xs"
                  : active
                  ? "bg-white border-[#D7E6DC] text-[#6B5850]"
                  : "bg-[#F7FBF8] border-[#D7E6DC] text-[#88766E] hover:border-[#6B5850]/40"
              }`}
              aria-label={`Beri ${star} bintang - ${RATING_META[star].label}`}
            >
              <Star
                className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                  active
                    ? "fill-[#C98A2E] text-[#C98A2E]"
                    : "fill-transparent text-[#88766E]/50"
                }`}
              />
              <span className="text-xs font-semibold">{star}</span>
            </button>
          );
        })}
        <span className="ml-1 inline-flex items-center px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
          {meta.label}
        </span>
      </div>
      <p className="text-xs text-[#88766E] italic">{meta.prompt}</p>
    </div>
  );
}
