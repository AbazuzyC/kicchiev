"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, UserPlus } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";

function DaftarContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const { register } = useLibrary();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = register({ name, username, email, password });
    if (!res.ok) {
      setError(res.error || "Pendaftaran gagal.");
      return;
    }
    router.push(nextUrl);
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="rounded-3xl bg-[#FFF8EF] border border-[#E3CBB1] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D0F8FF] border border-[#96C1C5] text-[#1E5B63] text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5" />
            Pendaftaran Anggota Baru
          </span>
          <h1 className="font-display text-3xl font-bold text-[#4A3230]">
            Buat Akun Pembaca
          </h1>
          <p className="text-sm text-[#8A6A66]">
            Daftar dalam hitungan detik untuk mulai meminjam koleksi digital
            selama 7 hari dan memberi ulasan buku.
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
              htmlFor="reg-name"
              className="block text-xs font-bold text-[#4A3230]"
            >
              Nama Lengkap
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Sari Wulandari"
              className="w-full px-4 py-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-username"
              className="block text-xs font-bold text-[#4A3230]"
            >
              Username
            </label>
            <input
              id="reg-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="mis. sariwulandari"
              className="w-full px-4 py-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-email"
              className="block text-xs font-bold text-[#4A3230]"
            >
              Alamat Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sari@email.com"
              className="w-full px-4 py-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-password"
              className="block text-xs font-bold text-[#4A3230]"
            >
              Kata Sandi (min. 6 karakter)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-4 py-3 rounded-xl bg-[#FFF0DE]/60 border border-[#E3CBB1] text-sm text-[#4A3230] focus:outline-none focus:border-[#694A47] focus:ring-2 focus:ring-[#D0F8FF]"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#694A47] text-[#FFF0DE] text-sm font-bold hover:bg-[#4A3230] transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#D0F8FF]" />
            Buat Akun & Masuk
          </button>
        </form>

        <p className="text-xs text-center text-[#8A6A66]">
          Sudah punya akun?{" "}
          <Link
            href={
              nextUrl && nextUrl !== "/"
                ? `/masuk?next=${encodeURIComponent(nextUrl)}`
                : "/masuk"
            }
            className="font-bold text-[#694A47] underline"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function DaftarPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-12 text-center text-sm text-[#8A6A66]">
          Memuat halaman pendaftaran...
        </div>
      }
    >
      <DaftarContent />
    </Suspense>
  );
}
