"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, RotateCcw } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";

export function Footer() {
  const { resetDemoData, isAdmin } = useLibrary();

  return (
    <footer className="mt-16 bg-[#6B5850] text-[#F7FBF8] border-t border-[#4A3C36]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#AEDDBB] text-[#234730] flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-lg">Kicchiev</span>
          <span className="text-xs text-[#F7FBF8]/70 hidden sm:inline">
            • Perpustakaan Digital
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-[#F7FBF8]/85">
          <Link href="/" className="hover:text-[#AEDDBB] transition">
            Beranda
          </Link>
          <Link href="/katalog" className="hover:text-[#AEDDBB] transition">
            Katalog
          </Link>
          {isAdmin ? (
            <Link href="/admin" className="hover:text-[#AEDDBB] transition">
              Admin
            </Link>
          ) : (
            <Link href="/rak-saya" className="hover:text-[#AEDDBB] transition">
              Rak Saya
            </Link>
          )}
          <Link href="/masuk" className="hover:text-[#AEDDBB] transition">
            Masuk
          </Link>
        </nav>

        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#AEDDBB] text-[#234730] text-xs font-bold hover:brightness-95 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Data Demo
        </button>
      </div>
    </footer>
  );
}
