"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Bot,
  ExternalLink,
  MessageCircleQuestion,
  Minimize2,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { makeId } from "@/lib/library-engine";
import {
  type BotSuggestionLink,
  generateLibrarianBotReply,
} from "@/lib/librarian-bot";

interface WidgetTurn {
  id: string;
  sender: "user" | "bot";
  text: string;
  links?: BotSuggestionLink[];
  sourceQuery?: string;
}

const WIDGET_PROMPTS = [
  "Apakah Arsitektur Web Modern tersedia?",
  "Ada foto bersejarah Batavia?",
  "Bagaimana cara pinjam & antre?",
];

export function FloatingLibrarianWidget() {
  const pathname = usePathname();
  const { isAdmin, books, galleryItems, getBookAvailability } = useLibrary();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<WidgetTurn[]>([
    {
      id: "widget-welcome",
      sender: "bot",
      text: "Halo! Saya Asisten Pustakawan Kicchiev. Tanyakan buku, foto galeri, aturan pinjam 7 hari, atau lokasi rak di menu Jalan-Jalan.",
      links: [
        { label: "Katalog Buku", href: "/katalog" },
        { label: "Galeri", href: "/galeri" },
      ],
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [turns, open]);

  // Do not render on Admin account/routes, Tanya Pustakawan page, or Reader page
  if (
    isAdmin ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/tanya-pustakawan") ||
    pathname.startsWith("/baca/")
  ) {
    return null;
  }

  const askAssistant = (rawQuery: string) => {
    const clean = rawQuery.trim();
    if (!clean) return;
    const reply = generateLibrarianBotReply(
      clean,
      books,
      galleryItems,
      getBookAvailability
    );
    const userTurn: WidgetTurn = {
      id: makeId("fw-u"),
      sender: "user",
      text: clean,
    };
    const botTurn: WidgetTurn = {
      id: makeId("fw-b"),
      sender: "bot",
      text: reply.text,
      links: reply.links,
      sourceQuery: reply.canEscalate ? clean : undefined,
    };
    setTurns((prev) => [...prev, userTurn, botTurn]);
    setInput("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askAssistant(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open ? (
        <div
          className="w-[calc(100vw-2rem)] sm:w-[390px] h-[520px] max-h-[78vh] rounded-3xl bg-white border border-[#D7E6DC] shadow-2xl flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Asisten Pustakawan Otomatis"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#6B5850] text-[#F7FBF8] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#AEDDBB] text-[#234730] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm leading-tight truncate">
                  Asisten Pustakawan
                </p>
                <p className="text-[10px] text-[#AEDDBB] font-semibold">
                  Otomatis • Berbasis Katalog Kicchiev
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#F7FBF8] transition cursor-pointer shrink-0"
              title="Perkecil chat"
              aria-label="Perkecil jendela chat pustakawan"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Shortcut to full Tanya Pustakawan page */}
          <div className="px-3.5 py-2 bg-[#EDF6EF] border-b border-[#D7E6DC] flex items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-[#234730] truncate">
              Perlu kirim pesan ke pustakawan?
            </span>
            <Link
              href="/tanya-pustakawan"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#234730] text-[#AEDDBB] text-[10px] font-bold hover:opacity-90 transition shrink-0"
            >
              Buka Tanya Pustakawan
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          {/* Quick prompt chips */}
          <div className="px-3.5 py-2 bg-[#F7FBF8] border-b border-[#D7E6DC] flex flex-wrap gap-1.5 shrink-0">
            {WIDGET_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askAssistant(prompt)}
                className="px-2.5 py-1 rounded-full bg-white border border-[#D7E6DC] text-[10px] font-semibold text-[#6B5850] hover:bg-[#AEDDBB]/50 hover:text-[#234730] transition cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F7FBF8]/55">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex gap-2 ${
                  turn.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {turn.sender === "bot" && (
                  <div className="w-6 h-6 rounded-full bg-[#6B5850] text-[#AEDDBB] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[84%] rounded-2xl px-3 py-2.5 text-xs space-y-2 ${
                    turn.sender === "user"
                      ? "bg-[#6B5850] text-[#F7FBF8] rounded-tr-xs"
                      : "bg-white border border-[#D7E6DC] text-[#4A3C36] rounded-tl-xs shadow-2xs"
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">
                    {turn.text}
                  </p>

                  {turn.links && turn.links.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {turn.links.map((link) => (
                        <Link
                          key={`${turn.id}-${link.href}-${link.label}`}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EDF6EF] border border-[#84BE96] text-[#234730] text-[10px] font-bold hover:bg-[#AEDDBB] transition"
                        >
                          {link.label}
                          <ArrowUpRight className="w-2.5 h-2.5" />
                        </Link>
                      ))}
                    </div>
                  )}

                  {turn.sourceQuery && (
                    <Link
                      href={`/tanya-pustakawan?topik=${encodeURIComponent(
                        turn.sourceQuery
                      )}`}
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6B5850] hover:underline"
                    >
                      <Sparkles className="w-3 h-3" />
                      Tanya langsung ke Pustakawan →
                    </Link>
                  )}
                </div>

                {turn.sender === "user" && (
                  <div className="w-6 h-6 rounded-full bg-[#AEDDBB] text-[#234730] flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}
            <div ref={scrollEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#D7E6DC] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya buku, foto, atau layanan..."
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-xs text-[#4A3C36] focus:outline-none focus:border-[#6B5850]"
            />
            <button
              type="submit"
              className="p-2.5 rounded-xl bg-[#6B5850] text-[#AEDDBB] hover:bg-[#4A3C36] transition cursor-pointer shrink-0"
              aria-label="Kirim pertanyaan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2.5 pl-4 pr-5 py-3 rounded-full bg-[#6B5850] text-[#F7FBF8] shadow-xl border border-[#4A3C36]/30 hover:bg-[#4A3C36] hover:scale-[1.02] transition cursor-pointer"
          aria-label="Buka Asisten Tanya Pustakawan"
        >
          <span className="relative flex items-center justify-center">
            <MessageCircleQuestion className="w-5 h-5 text-[#AEDDBB]" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#AEDDBB]" />
          </span>
          <span className="text-xs sm:text-sm font-bold tracking-tight">
            Tanya Pustakawan
          </span>
        </button>
      )}
    </div>
  );
}
