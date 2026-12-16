"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Compass, Images, MessageCircleQuestion } from "lucide-react";
import {
  LIBRARY_ZONES,
  VirtualLibrary3D,
  type ZoneId,
} from "@/components/VirtualLibrary3D";

function Peta3DContent() {
  const searchParams = useSearchParams();
  const zonaParam = searchParams.get("zona") as ZoneId | null;
  const validZone = LIBRARY_ZONES.some((z) => z.id === zonaParam)
    ? (zonaParam as ZoneId)
    : "lobby";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
            <Compass className="w-3.5 h-3.5" />
            Jelajah Virtual Interaktif 3D
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3C36]">
            Peta Virtual 3D Perpustakaan Kicchiev
          </h1>
          <p className="text-sm text-[#88766E] max-w-2xl">
            Berkeliling ruang perpustakaan fisik secara langsung: kunjungi Lobby
            Pustakawan, susuri lorong rak buku Zona A–C, masuk Pojok Audiobook,
            hingga pameran Galeri Arsip.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Link
            href="/galeri"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D7E6DC] text-xs font-bold text-[#6B5850] hover:bg-[#EDF6EF] transition"
          >
            <Images className="w-3.5 h-3.5" />
            Katalog Galeri
          </Link>
          <Link
            href="/tanya-pustakawan"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
          >
            <MessageCircleQuestion className="w-3.5 h-3.5 text-[#AEDDBB]" />
            Tanya Pustakawan
          </Link>
        </div>
      </div>

      <VirtualLibrary3D key={validZone} initialZone={validZone} />
    </div>
  );
}

export default function Peta3DPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat Ruangan Perpustakaan 3D...
        </div>
      }
    >
      <Peta3DContent />
    </Suspense>
  );
}
