"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, LogIn } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";

function MasukContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const { login } = useLibrary();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(identifier, password);
    if (!res.ok) {
      setError(res.error || "Gagal masuk.");
      return;
    }
    if (res.role === "admin" && nextUrl === "/") {
      router.push("/admin");
      return;
    }
    router.push(nextUrl);
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="rounded-3xl bg-white border border-[#D7E6DC] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5" />
            Masuk Akun Kicchiev
          </span>
          <h1 className="font-display text-3xl font-bold text-[#4A3C36]">
            Masuk ke Kicchiev
          </h1>
          <p className="text-sm text-[#88766E]">
            Masuk untuk meminjam buku digital, mendengar Audiobook, dan
            mengelola koleksi.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-[#FBECE9] border border-[#E5B5AE] px-4 py-3 text-xs font-semibold text-[#A64438]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-identifier"
              className="block text-xs font-bold text-[#4A3C36]"
            >
              Email atau Username
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="nama@email.com atau username"
              className="w-full px-4 py-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850] focus:ring-2 focus:ring-[#AEDDBB]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-bold text-[#4A3C36]"
            >
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full px-4 py-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850] focus:ring-2 focus:ring-[#AEDDBB]"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#AEDDBB]" />
            Masuk Sekarang
          </button>
        </form>

        <p className="text-xs text-center text-[#88766E]">
          Belum punya akun?{" "}
          <Link
            href={
              nextUrl && nextUrl !== "/"
                ? `/daftar?next=${encodeURIComponent(nextUrl)}`
                : "/daftar"
            }
            className="font-bold text-[#6B5850] underline"
          >
            Daftar Akun Baru
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function MasukPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat halaman masuk...
        </div>
      }
    >
      <MasukContent />
    </Suspense>
  );
}
