"use client";

import React, { useState } from "react";
import { useMediaUrl } from "@/lib/use-media-url";
import type { GalleryArtworkMotif, GalleryItem } from "@/types/library";

interface GalleryArtworkProps {
  item: GalleryItem;
  className?: string;
}

function ArchivalPlate({
  motif,
  bg,
  accent,
  era,
}: {
  motif: GalleryArtworkMotif;
  bg: string;
  accent: string;
  era: GalleryItem["era"];
}) {
  const sepiaFilter = era === "bersejarah";
  const strokeCol = sepiaFilter ? "#EADFCB" : accent;
  const softFill = sepiaFilter ? "rgba(234, 223, 203, 0.16)" : "rgba(174, 221, 187, 0.2)";

  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{ backgroundColor: bg }}
    >
      {/* Subtle archival mat border */}
      <div
        className="absolute inset-3 border rounded-xl pointer-events-none opacity-45"
        style={{ borderColor: strokeCol }}
      />
      <svg
        viewBox="0 0 320 220"
        className="w-full h-full p-4"
        aria-hidden="true"
      >
        {motif === "batavia-harbor" && (
          <g>
            <circle cx="240" cy="64" r="24" fill={softFill} />
            <path
              d="M20 154 Q85 144 160 156 T300 150 L300 192 L20 192 Z"
              fill={softFill}
            />
            <path
              d="M58 148 L112 148 L98 166 L68 166 Z"
              fill="none"
              stroke={strokeCol}
              strokeWidth="2.5"
            />
            <line x1="85" y1="62" x2="85" y2="148" stroke={strokeCol} strokeWidth="2.5" />
            <polygon points="87,68 124,132 87,132" fill={softFill} stroke={strokeCol} strokeWidth="2" />
            <polygon points="83,82 54,134 83,134" fill={softFill} stroke={strokeCol} strokeWidth="2" />
            <path
              d="M150 150 L238 150 L224 168 L164 168 Z"
              fill="none"
              stroke={strokeCol}
              strokeWidth="2.5"
            />
            <line x1="194" y1="74" x2="194" y2="150" stroke={strokeCol} strokeWidth="2.5" />
            <polygon points="196,80 228,136 196,136" fill={softFill} stroke={strokeCol} strokeWidth="2" />
            <rect x="242" y="106" width="44" height="44" fill="none" stroke={strokeCol} strokeWidth="2" />
            <polygon points="236,106 264,86 292,106" fill={softFill} stroke={strokeCol} strokeWidth="2" />
          </g>
        )}

        {motif === "botanical-plate" && (
          <g>
            <path
              d="M160 195 C158 145 162 100 160 44"
              fill="none"
              stroke={strokeCol}
              strokeWidth="3"
            />
            <path
              d="M160 148 C115 142 90 112 96 86 C126 92 148 118 160 148 Z"
              fill={softFill}
              stroke={strokeCol}
              strokeWidth="2"
            />
            <path
              d="M160 124 C205 118 230 88 224 62 C194 68 172 94 160 124 Z"
              fill={softFill}
              stroke={strokeCol}
              strokeWidth="2"
            />
            <circle cx="160" cy="48" r="18" fill="none" stroke={strokeCol} strokeWidth="2" />
            <circle cx="144" cy="54" r="11" fill={softFill} stroke={strokeCol} strokeWidth="1.8" />
            <circle cx="176" cy="54" r="11" fill={softFill} stroke={strokeCol} strokeWidth="1.8" />
            <circle cx="160" cy="34" r="11" fill={softFill} stroke={strokeCol} strokeWidth="1.8" />
            <circle cx="160" cy="50" r="6" fill={strokeCol} />
            <path
              d="M126 176 Q160 164 194 176"
              fill="none"
              stroke={strokeCol}
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          </g>
        )}

        {motif === "archipelago-map" && (
          <g>
            <circle cx="256" cy="58" r="24" fill="none" stroke={strokeCol} strokeWidth="1.8" />
            <path d="M256 28 L260 54 L286 58 L260 62 L256 88 L252 62 L226 58 L252 54 Z" fill={strokeCol} opacity="0.7" />
            <path
              d="M42 128 Q78 106 112 126 T182 118 Q214 96 248 122 T284 148"
              fill="none"
              stroke={strokeCol}
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <path d="M46 96 C68 86 96 92 104 110 C82 120 56 116 46 96 Z" fill={softFill} stroke={strokeCol} strokeWidth="2" />
            <path d="M124 134 C146 124 188 128 196 146 C172 158 134 152 124 134 Z" fill={softFill} stroke={strokeCol} strokeWidth="2" />
            <path d="M204 94 C220 88 238 96 232 114 C216 118 200 110 204 94 Z" fill={softFill} stroke={strokeCol} strokeWidth="2" />
            <circle cx="112" cy="126" r="4" fill={strokeCol} />
            <circle cx="222" cy="108" r="4" fill={strokeCol} />
          </g>
        )}

        {motif === "observatory-dome" && (
          <g>
            <circle cx="72" cy="48" r="2.5" fill={strokeCol} />
            <circle cx="118" cy="34" r="3" fill={strokeCol} />
            <circle cx="242" cy="44" r="3" fill={strokeCol} />
            <circle cx="268" cy="76" r="2" fill={strokeCol} />
            <path
              d="M90 132 A70 68 0 0 1 230 132 Z"
              fill={softFill}
              stroke={strokeCol}
              strokeWidth="2.5"
            />
            <rect x="82" y="132" width="156" height="46" rx="4" fill="none" stroke={strokeCol} strokeWidth="2.5" />
            <path d="M150 66 L172 66 L166 132 L156 132 Z" fill="none" stroke={strokeCol} strokeWidth="2" />
            <line x1="162" y1="92" x2="224" y2="42" stroke={strokeCol} strokeWidth="4" strokeLinecap="round" />
            <line x1="52" y1="178" x2="268" y2="178" stroke={strokeCol} strokeWidth="2" />
          </g>
        )}

        {motif === "reading-pavilion" && (
          <g>
            <path
              d="M62 174 L62 84 A98 76 0 0 1 258 84 L258 174"
              fill={softFill}
              stroke={strokeCol}
              strokeWidth="2.5"
            />
            <rect x="96" y="114" width="128" height="12" rx="3" fill="none" stroke={strokeCol} strokeWidth="2" />
            <line x1="110" y1="126" x2="110" y2="174" stroke={strokeCol} strokeWidth="2.5" />
            <line x1="210" y1="126" x2="210" y2="174" stroke={strokeCol} strokeWidth="2.5" />
            <path d="M160 36 L160 72" stroke={strokeCol} strokeWidth="2" />
            <polygon points="142,84 178,84 170,72 150,72" fill={softFill} stroke={strokeCol} strokeWidth="2" />
            <rect x="132" y="100" width="24" height="14" rx="2" fill="none" stroke={strokeCol} strokeWidth="1.8" />
            <rect x="164" y="102" width="20" height="12" rx="2" fill="none" stroke={strokeCol} strokeWidth="1.8" />
          </g>
        )}

        {motif === "spice-vessel" && (
          <g>
            <rect x="44" y="34" width="232" height="152" rx="10" fill="none" stroke={strokeCol} strokeWidth="1.5" strokeDasharray="6 4" />
            <path
              d="M132 56 L188 56 L180 74 C206 94 206 142 182 168 L138 168 C114 142 114 94 140 74 Z"
              fill={softFill}
              stroke={strokeCol}
              strokeWidth="2.5"
            />
            <path d="M128 112 L192 112" stroke={strokeCol} strokeWidth="2" />
            <path d="M132 132 L188 132" stroke={strokeCol} strokeWidth="2" />
            <polygon points="160,90 172,102 160,112 148,102" fill={strokeCol} opacity="0.7" />
            <circle cx="84" cy="110" r="16" fill="none" stroke={strokeCol} strokeWidth="2" />
            <circle cx="236" cy="110" r="16" fill="none" stroke={strokeCol} strokeWidth="2" />
          </g>
        )}
      </svg>

      {/* Subtle archival footer watermark */}
      <div
        className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-[10px] font-mono-code opacity-80 pointer-events-none"
        style={{ color: strokeCol }}
      >
        <span>{itemLabel(era)}</span>
        <span className="truncate ml-2">{motif.toUpperCase()}</span>
      </div>
    </div>
  );
}

function itemLabel(era: GalleryItem["era"]) {
  return era === "bersejarah" ? "ARSIP BERSEJARAH" : "KOLEKSI TERBARU";
}

export function GalleryArtwork({ item, className = "" }: GalleryArtworkProps) {
  const resolved = useMediaUrl(item.imageSrc);
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);

  if (resolved && erroredSrc !== resolved) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#EDF6EF] ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolved}
          alt={item.title}
          onError={() => setErroredSrc(resolved)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <ArchivalPlate
        motif={item.artworkMotif || "reading-pavilion"}
        bg={item.palette?.bg || (item.era === "bersejarah" ? "#5B4A41" : "#385742")}
        accent={item.palette?.accent || "#AEDDBB"}
        era={item.era}
      />
    </div>
  );
}
