"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, LogIn, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { ADMIN_USER, DEMO_USERS } from "@/data/seed";

function MasukContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const { login, switchDemoAccount } = useLibrary();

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
    router.push(nextUrl);
  };

  const handleDemoLogin = (userId: string, fallbackRoute?: string) => {
    switchDemoAccount(userId);
    router.push(fallbackRoute || nextUrl);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Login Card */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-[#D7E6DC] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              Portal Masuk Kicchiev
            </span>
            <h1 className="font-display text-3xl font-bold text-[#4A3C36]">
              Masuk ke Kicchiev
            </h1>
            <p className="text-sm text-[#88766E]">
              Gunakan akun Pembaca atau akun Admin untuk mengelola koleksi dan
              meminjam buku.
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
                placeholder="mis. admin@kicchiev.id atau nadia@kicchiev.id"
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
            Belum punya akun pembaca?{" "}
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

        {/* Demo Quick Switch Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-[#6B5850] text-[#F7FBF8] p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] text-[#234730] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Akun Demo Instan
            </span>
            <h2 className="font-display text-2xl font-bold">
              Admin & Pembaca Demo
            </h2>
            <p className="text-xs text-[#F7FBF8]/80 leading-relaxed">
              Pilih Admin untuk menambah buku, Audiobook, dan melihat statistik,
              atau pilih Pembaca untuk mencoba antrean.
            </p>
          </div>

          <div className="space-y-2.5">
            {/* Admin Quick Card */}
            <button
              type="button"
              onClick={() =>
                handleDemoLogin(
                  ADMIN_USER.id,
                  nextUrl === "/" ? "/admin" : nextUrl
                )
              }
              className="w-full text-left rounded-2xl bg-[#AEDDBB] text-[#234730] border border-[#84BE96] p-3.5 transition flex items-center justify-between gap-3 hover:brightness-95 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#6B5850] text-[#AEDDBB] text-xs font-bold flex items-center justify-center shrink-0">
                  {ADMIN_USER.avatarInitials}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">
                    {ADMIN_USER.name} (Admin)
                  </p>
                  <p className="text-[11px] opacity-85 truncate">
                    {ADMIN_USER.email} • sandi: {ADMIN_USER.password}
                  </p>
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 shrink-0" />
            </button>

            {/* Reader Demo Cards */}
            {DEMO_USERS.slice(0, 3).map((user, index) => (
              <button
                key={user.id}
                type="button"
                onClick={() => handleDemoLogin(user.id)}
                className="w-full text-left rounded-2xl bg-[#F7FBF8]/10 hover:bg-[#AEDDBB] hover:text-[#234730] border border-[#F7FBF8]/20 p-3.5 transition flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#AEDDBB] text-[#234730] text-xs font-bold flex items-center justify-center shrink-0">
                    {user.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{user.name}</p>
                    <p className="text-[11px] opacity-80 truncate">
                      {user.email}
                      {index === 0
                        ? " • Pinjaman & Antrean #1"
                        : " • Pembaca Demo"}
                    </p>
                  </div>
                </div>
                <UserCheck className="w-4 h-4 shrink-0 opacity-80 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MasukPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat halaman masuk...
        </div>
      }
    >
      <MasukContent />
    </Suspense>
  );
}
