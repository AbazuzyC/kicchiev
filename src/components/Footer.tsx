"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, RotateCcw } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";

export function Footer() {
  const { resetDemoData } = useLibrary();

  return (
    <footer className="mt-16 bg-[#694A47] text-[#FFF0DE] border-t border-[#4A3230]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#D0F8FF] text-[#1E5B63] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="font-display font-bold text-xl">
                Pustaka Kicchiev
              </span>
            </div>
            <p className="text-sm text-[#FFF0DE]/80 leading-relaxed max-w-sm">
              Perpustakaan digital online bergaya editorial dengan sistem
              multi-eksemplar, antrean otomatis, pembaca PDF terintegrasi, dan
              durasi peminjaman 7 hari.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D0F8FF]">
              Navigasi Cepat
            </h4>
            <ul className="space-y-2 text-sm text-[#FFF0DE]/85">
              <li>
                <Link href="/" className="hover:text-[#D0F8FF] transition">
                  Beranda Perpustakaan
                </Link>
              </li>
              <li>
                <Link href="/katalog" className="hover:text-[#D0F8FF] transition">
                  Katalog & Pencarian Buku
                </Link>
              </li>
              <li>
                <Link href="/rak-saya" className="hover:text-[#D0F8FF] transition">
                  Rak Pinjaman & Antrean Saya
                </Link>
              </li>
              <li>
                <Link href="/masuk" className="hover:text-[#D0F8FF] transition">
                  Masuk / Daftar Anggota
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D0F8FF]">
              Mode Demo & Pengujian
            </h4>
            <p className="text-xs text-[#FFF0DE]/80 leading-relaxed">
              Seluruh koleksi buku, PDF, antrean, peminjaman 7 hari, dan ulasan
              tersimpan di peramban Anda untuk simulasi interaktif tanpa perlu
              server admin terpisah.
            </p>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#D0F8FF] text-[#1E5B63] text-xs font-bold hover:brightness-95 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Data Demo Awal
            </button>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#FFF0DE]/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FFF0DE]/70">
          <p>© 2026 Pustaka Kicchiev — Perpustakaan Digital Online.</p>
          <p>Palet Editorial #FFF0DE • #694A47 • #D0F8FF</p>
        </div>
      </div>
    </footer>
  );
}
