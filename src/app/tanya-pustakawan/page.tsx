"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  Flag,
  MessageCircleQuestion,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatDateTime } from "@/lib/format";
import { makeId } from "@/lib/library-engine";
import {
  type BotSuggestionLink,
  generateLibrarianBotReply,
} from "@/lib/librarian-bot";
import type { LibrarianTicketCategory } from "@/types/library";

interface ChatTurn {
  id: string;
  sender: "user" | "bot";
  text: string;
  links?: BotSuggestionLink[];
  sourceQuery?: string;
}

const SUGGESTED_PROMPTS = [
  "Apakah buku Arsitektur Web Modern tersedia?",
  "Ada koleksi foto bersejarah Batavia?",
  "Rekomendasi koleksi Audiobook Kicchiev",
  "Bagaimana cara pinjam dan antre 7 hari?",
  "Di mana lokasi rak di Peta Virtual 3D?",
];

const TICKET_CATEGORIES: LibrarianTicketCategory[] = [
  "Referensi Koleksi",
  "Peminjaman & Antrean",
  "Galeri & Arsip",
  "Laporan Pengguna",
  "Keamanan & Akun",
];

function TanyaPustakawanInner({ initialTopic }: { initialTopic: string }) {
  const {
    currentUser,
    isAdmin,
    books,
    galleryItems,
    librarianTickets,
    getBookAvailability,
    submitLibrarianTicket,
  } = useLibrary();

  const [chatInput, setChatInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: "welcome-bot",
      sender: "bot",
      text: "Halo! Saya Asisten Pustakawan Kicchiev. Tanyakan ketersediaan buku, arsip foto/citra diam di Katalog Galeri, aturan pinjam 7 hari, atau lokasi rak di Peta Virtual 3D. Jika butuh informasi lebih spesifik dari petugas manusia, Anda juga bisa mengirim pesan langsung melalui formulir di samping.",
      links: [
        { label: "Katalog Buku", href: "/katalog" },
        { label: "Katalog Galeri", href: "/galeri" },
        { label: "Peta Virtual 3D", href: "/peta-3d", badge: "3D" },
      ],
    },
  ]);

  // Human librarian / report form
  const [senderName, setSenderName] = useState(currentUser?.name || "");
  const [senderEmail, setSenderEmail] = useState(currentUser?.email || "");
  const [category, setCategory] = useState<LibrarianTicketCategory>(
    initialTopic.toLowerCase().includes("galeri")
      ? "Galeri & Arsip"
      : "Referensi Koleksi"
  );
  const [subject, setSubject] = useState(initialTopic);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length > 1) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [turns.length]);

  const visibleTickets = useMemo(() => {
    const sorted = [...librarianTickets].sort((a, b) => b.createdAt - a.createdAt);
    if (isAdmin) return sorted;
    if (currentUser) {
      return sorted.filter(
        (t) => t.userId === currentUser.id || t.senderEmail === currentUser.email
      );
    }
    return sorted.filter((t) => t.status === "dibalas").slice(0, 3);
  }, [librarianTickets, isAdmin, currentUser]);

  const askBot = (question: string) => {
    const clean = question.trim();
    if (!clean) return;
    const reply = generateLibrarianBotReply(
      clean,
      books,
      galleryItems,
      getBookAvailability
    );

    const userTurn: ChatTurn = {
      id: makeId("turn-u"),
      sender: "user",
      text: clean,
    };
    const botTurn: ChatTurn = {
      id: makeId("turn-b"),
      sender: "bot",
      text: reply.text,
      links: reply.links,
      sourceQuery: reply.canEscalate ? clean : undefined,
    };

    setTurns((prev) => [...prev, userTurn, botTurn]);
    setChatInput("");
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askBot(chatInput);
  };

  const handleEscalateToForm = (q: string) => {
    setSubject(`Pertanyaan Lanjutan: ${q.slice(0, 60)}`);
    setMessage(
      `Halo Pustakawan, saya membutuhkan informasi lebih spesifik mengenai: "${q}".`
    );
    setFormSuccess(null);
  };

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const res = submitLibrarianTicket({
      senderName: currentUser?.name || senderName,
      senderEmail: currentUser?.email || senderEmail,
      category,
      subject,
      message,
    });

    if (!res.ok) {
      setFormError(res.message);
      return;
    }

    setFormSuccess(res.message);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
            <MessageCircleQuestion className="w-3.5 h-3.5" />
            Layanan Referensi & Bantuan Pembaca
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3C36]">
            Tanya Pustakawan Kicchiev
          </h1>
          <p className="text-sm text-[#88766E] max-w-2xl">
            Dapatkan jawaban instan dari Asisten Katalog Otomatis atau kirimkan
            pertanyaan spesifik maupun laporan langsung ke Pustakawan & Admin.
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/admin?tab=pesan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition self-start sm:self-auto"
          >
            <ShieldCheck className="w-4 h-4 text-[#AEDDBB]" />
            Kelola & Balas di Dashboard Admin
          </Link>
        )}
      </div>

      {/* Main Split: Chatbot (Left) + Direct Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: AUTOMATED CATALOG CHATBOT */}
        <section className="lg:col-span-7 rounded-3xl bg-white border border-[#D7E6DC] shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-[#EDF6EF] border-b border-[#D7E6DC] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#6B5850] text-[#AEDDBB] flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-[#4A3C36]">
                  Asisten Pustakawan Otomatis
                </h2>
                <p className="text-[11px] text-[#234730] font-semibold">
                  Terhubung langsung dengan {books.length} buku & {galleryItems.length} koleksi galeri
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#AEDDBB] text-[#234730] text-[10px] font-bold">
              Aktif 24/7
            </span>
          </div>

          {/* Suggested Prompts */}
          <div className="px-5 py-3 bg-[#F7FBF8] border-b border-[#D7E6DC] flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askBot(prompt)}
                className="px-3 py-1 rounded-full bg-white border border-[#D7E6DC] text-[11px] font-semibold text-[#6B5850] hover:bg-[#AEDDBB]/50 hover:text-[#234730] transition cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div className="p-5 space-y-4 max-h-[430px] overflow-y-auto bg-[#F7FBF8]/50">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex gap-3 ${
                  turn.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {turn.sender === "bot" && (
                  <div className="w-8 h-8 rounded-full bg-[#6B5850] text-[#AEDDBB] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm space-y-2.5 ${
                    turn.sender === "user"
                      ? "bg-[#6B5850] text-[#F7FBF8] rounded-tr-xs"
                      : "bg-white border border-[#D7E6DC] text-[#4A3C36] rounded-tl-xs shadow-2xs"
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">
                    {turn.text}
                  </p>

                  {turn.links && turn.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {turn.links.map((link) => (
                        <Link
                          key={`${turn.id}-${link.href}-${link.label}`}
                          href={link.href}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EDF6EF] border border-[#84BE96] text-[#234730] text-[11px] font-bold hover:bg-[#AEDDBB] transition"
                        >
                          {link.label}
                          {link.badge && (
                            <span className="px-1.5 py-0.2 rounded-full bg-white text-[9px]">
                              {link.badge}
                            </span>
                          )}
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      ))}
                    </div>
                  )}

                  {turn.sourceQuery && (
                    <button
                      type="button"
                      onClick={() => handleEscalateToForm(turn.sourceQuery!)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6B5850] hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      Teruskan pertanyaan ini ke Pustakawan →
                    </button>
                  )}
                </div>

                {turn.sender === "user" && (
                  <div className="w-8 h-8 rounded-full bg-[#AEDDBB] text-[#234730] flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input */}
          <form
            onSubmit={handleChatSubmit}
            className="p-4 bg-white border-t border-[#D7E6DC] flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ketik pertanyaan seputar buku, arsip foto, atau layanan..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] focus:outline-none focus:border-[#6B5850] focus:ring-2 focus:ring-[#AEDDBB]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs sm:text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4 text-[#AEDDBB]" />
              Tanya
            </button>
          </form>
        </section>

        {/* RIGHT: FORM KIRIM PESAN KE PUSTAKAWAN / LAPORAN */}
        <section className="lg:col-span-5 rounded-3xl bg-white border border-[#D7E6DC] p-6 shadow-xs space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-[#4A3C36]">
              Kirim Pesan ke Pustakawan
            </h2>
            <p className="text-xs text-[#88766E]">
              Butuh riset referensi khusus, permintaan koleksi, atau melaporkan masalah? Pesan langsung masuk ke notifikasi Admin.
            </p>
          </div>

          {formError && (
            <div className="rounded-xl bg-[#FBECE9] border border-[#E5B5AE] px-3.5 py-2.5 text-xs font-semibold text-[#A64438]">
              {formError}
            </div>
          )}

          {formSuccess && (
            <div className="rounded-xl bg-[#AEDDBB]/50 border border-[#84BE96] px-3.5 py-2.5 text-xs font-bold text-[#234730]">
              {formSuccess}
            </div>
          )}

          <form onSubmit={handleTicketSubmit} className="space-y-3.5">
            {!currentUser && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#4A3C36]">
                    Nama Anda
                  </label>
                  <input
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="w-full px-3 py-2 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs text-[#4A3C36]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#4A3C36]">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="email@contoh.com"
                    className="w-full px-3 py-2 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs text-[#4A3C36]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#4A3C36]">
                Kategori Pertanyaan / Laporan
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as LibrarianTicketCategory)
                }
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs font-semibold text-[#4A3C36]"
              >
                {TICKET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#4A3C36]">
                Subjek *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="mis. Permintaan sumber primer sejarah maritim"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs text-[#4A3C36]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#4A3C36]">
                Pertanyaan atau Detail Laporan *
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tuliskan informasi spesifik yang Anda butuhkan dari pustakawan..."
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs text-[#4A3C36]"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer"
            >
              {category === "Laporan Pengguna" || category === "Keamanan & Akun" ? (
                <Flag className="w-4 h-4 text-[#AEDDBB]" />
              ) : (
                <Send className="w-4 h-4 text-[#AEDDBB]" />
              )}
              Kirim ke Pustakawan & Admin
            </button>
          </form>
        </section>
      </div>

      {/* TICKETS & ADMIN REPLIES HISTORY */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-[#4A3C36]">
            {currentUser
              ? isAdmin
                ? "Daftar Pesan Masuk Terbaru"
                : "Riwayat Pertanyaan & Balasan Pustakawan Anda"
              : "Contoh Tanya-Jawab Pustakawan"}
          </h2>
          {!currentUser && (
            <Link
              href="/masuk?next=/tanya-pustakawan"
              className="text-xs font-bold text-[#6B5850] underline"
            >
              Masuk akun untuk melacak riwayat & menerima notifikasi balasan →
            </Link>
          )}
        </div>

        {visibleTickets.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#D7E6DC] p-8 text-center text-sm text-[#88766E]">
            Belum ada pertanyaan yang dikirim. Gunakan formulir di atas untuk mulai bertanya ke Pustakawan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleTickets.map((t) => (
              <div
                key={t.id}
                className="rounded-3xl bg-white border border-[#D7E6DC] p-5 space-y-3 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F7FBF8] border border-[#D7E6DC] text-[11px] font-bold text-[#6B5850]">
                    {t.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      t.status === "menunggu"
                        ? "bg-[#FDF3E3] text-[#8E5B13]"
                        : "bg-[#AEDDBB] text-[#234730]"
                    }`}
                  >
                    {t.status === "menunggu" ? (
                      <>
                        <Clock className="w-3 h-3" />
                        Menunggu Balasan
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        {t.status === "selesai" ? "Selesai" : "Dibalas Pustakawan"}
                      </>
                    )}
                  </span>
                </div>

                <div>
                  <h3 className="font-display font-bold text-base text-[#4A3C36]">
                    {t.subject}
                  </h3>
                  <p className="text-[11px] text-[#88766E]">
                    {t.senderName} • {formatDateTime(t.createdAt)}
                  </p>
                </div>

                <p className="text-xs text-[#6B5850] bg-[#F7FBF8] border border-[#D7E6DC] rounded-xl p-3 leading-relaxed">
                  {t.message}
                </p>

                {t.reply && (
                  <div className="rounded-xl bg-[#EDF6EF] border border-[#84BE96] p-3 space-y-1">
                    <p className="text-[11px] font-bold text-[#234730]">
                      Balasan {t.reply.adminName} •{" "}
                      {formatDateTime(t.reply.repliedAt)}
                    </p>
                    <p className="text-xs text-[#234730] leading-relaxed">
                      {t.reply.message}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function TanyaPustakawanContent() {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topik") || "";
  return <TanyaPustakawanInner key={initialTopic} initialTopic={initialTopic} />;
}

export default function TanyaPustakawanPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat Tanya Pustakawan...
        </div>
      }
    >
      <TanyaPustakawanContent />
    </Suspense>
  );
}
