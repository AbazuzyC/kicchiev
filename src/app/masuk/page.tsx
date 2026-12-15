"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, LogIn, Sparkles, UserCheck } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { DEMO_USERS } from "@/data/seed";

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

  const handleDemoLogin = (userId: string) => {
    switchDemoAccount(userId);
    router.push(nextUrl);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Login Card */}
        <div className="lg:col-span-7 rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              Portal Anggota Pembaca
            </span>
            <h1 className="font-display text-3xl font-bold text-[#4A3230]">
              Masuk ke Pustaka Kicchiev
            </h1>
            <p className="text-sm text-[#8A6A66]">
              Cukup satu akun pembaca — langsung pinjam buku, masuk antrean,
              baca PDF selama 7 hari, dan tulis ulasan.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FCE8E4] border border-[#E0A79E] px-4 py-3 text-xs font-semibold text-[#B84A39]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-identifier"
                className="block text-xs font-bold text-[#4A3230]"
              >
                Email atau Username
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="mis. nadia@pustaka.id atau nadia"
                className="w-full px-4 py-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-[#4A3230]"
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
                className="w-full px-4 py-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#694A47] text-[#FFF0DE] text-sm font-bold hover:bg-[#4A3230] transition cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#D0F8FF]" />
              Masuk Sekarang
            </button>
          </form>

          <p className="text-xs text-center text-[#8A6A66]">
            Belum punya akun pembaca?{" "}
            <Link
              href={
                nextUrl && nextUrl !== "/"
                  ? `/daftar?next=${encodeURIComponent(nextUrl)}`
                  : "/daftar"
              }
              className="font-bold text-[#694A47] underline"
            >
              Daftar Akun Baru
            </Link>
          </p>
        </div>

        {/* Demo Quick Switch Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-[#694A47] text-[#FFF0DE] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D0F8FF] text-[#1E5B63] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Akun Demo Instan
            </span>
            <h2 className="font-display text-2xl font-bold">
              Uji Antrean Antar Pembaca
            </h2>
            <p className="text-xs text-[#FFF0DE]/80 leading-relaxed">
              Klik salah satu akun pembaca di bawah ini untuk langsung mencoba
              peminjaman aktif, posisi antrean #1, atau bergantian membaca
              eksemplar. (Sandi manual semua akun demo:{" "}
              <code className="font-mono-code bg-black/20 px-1.5 py-0.5 rounded">
                pustaka123
              </code>
              )
            </p>
          </div>

          <div className="space-y-2.5">
            {DEMO_USERS.map((user, index) => (
              <button
                key={user.id}
                type="button"
                onClick={() => handleDemoLogin(user.id)}
                className="w-full text-left rounded-2xl bg-[#FFF0DE]/10 hover:bg-[#D0F8FF] hover:text-[#1E5B63] border border-[#FFF0DE]/20 p-3.5 transition flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#D0F8FF] text-[#1E5B63] text-xs font-bold flex items-center justify-center shrink-0">
                    {user.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{user.name}</p>
                    <p className="text-[11px] opacity-80 truncate">
                      {user.email}
                      {index === 0
                        ? " • 1 Pinjaman Aktif & Antrean #1"
                        : index === 1
                        ? " • Pemegang Copy Buku Populer"
                        : " • Anggota Pembaca"}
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
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-[#8A6A66]">
          Memuat halaman masuk...
        </div>
      }
    >
      <MasukContent />
    </Suspense>
  );
}
