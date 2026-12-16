"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  Calendar,
  Camera,
  FileCheck2,
  Flag,
  Hash,
  Image as ImageIcon,
  Layers,
  MapPin,
  MessageCircleQuestion,
  Pencil,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { GalleryArtwork } from "@/components/GalleryArtwork";
import { useLibrary } from "@/context/LibraryContext";
import { searchGalleryItems } from "@/lib/library-engine";
import type { GalleryEra, GalleryItem, GalleryMediaType } from "@/types/library";

type MediaFilter = "semua" | GalleryMediaType;
type EraFilter = "semua" | GalleryEra;

const MEDIA_LABELS: Record<GalleryMediaType, string> = {
  foto: "Foto",
  gambar: "Gambar / Ilustrasi",
  "citra-diam": "Citra Diam",
};

function GalleryDetailModal({
  item,
  onClose,
}: {
  item: GalleryItem;
  onClose: () => void;
}) {
  const { currentUser, isAdmin, submitLibrarianTicket } = useLibrary();
  const [zoomed, setZoomed] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMsg, setReportMsg] = useState("");
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSendReport = (e: React.FormEvent) => {
    e.preventDefault();
    setReportError(null);
    const res = submitLibrarianTicket({
      senderName: currentUser?.name || "Pengunjung Galeri",
      senderEmail: currentUser?.email || "pengunjung@kicchiev.id",
      category: "Laporan Pengguna",
      subject: `Laporan Koleksi Galeri: ${item.callNumber}`,
      message: reportMsg,
      relatedItemTitle: item.title,
    });
    if (!res.ok) {
      setReportError(res.message);
      return;
    }
    setReportSent(true);
    setReportMsg("");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#4A3C36]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-3xl bg-white border border-[#D7E6DC] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#EDF6EF] border-b border-[#D7E6DC]">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-mono-code text-xs font-bold px-2.5 py-1 rounded-full bg-[#6B5850] text-[#AEDDBB]">
              {item.callNumber}
            </span>
            <span className="text-xs font-bold text-[#234730] bg-[#AEDDBB] px-2.5 py-1 rounded-full">
              {MEDIA_LABELS[item.mediaType]}
            </span>
            <span className="text-xs font-semibold text-[#6B5850] bg-white border border-[#D7E6DC] px-2.5 py-1 rounded-full">
              {item.era === "bersejarah" ? "Arsip Bersejarah" : "Koleksi Terbaru"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white border border-[#D7E6DC] text-[#6B5850] hover:bg-[#FBECE9] hover:text-[#A64438] transition cursor-pointer shrink-0"
            aria-label="Tutup detail galeri"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 max-h-[82vh] overflow-y-auto">
          {/* Left Visual Stage */}
          <div className="lg:col-span-6 bg-[#2A221E] p-4 sm:p-6 flex flex-col justify-between gap-3">
            <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-white/15 bg-black/20">
              <div
                className={`w-full h-full transition-transform duration-300 ${
                  zoomed ? "scale-140 cursor-zoom-out" : "scale-100 cursor-zoom-in"
                }`}
                onClick={() => setZoomed((z) => !z)}
              >
                <GalleryArtwork item={item} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#F7FBF8]/80">
              <span className="truncate">{item.formatSpec}</span>
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer shrink-0"
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="w-3.5 h-3.5" />
                    Reset Zoom
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5" />
                    Perbesar Citra
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Bibliographic Description */}
          <div className="lg:col-span-6 p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#88766E]">
                {item.category}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#4A3C36] leading-snug">
                {item.title}
              </h2>
            </div>

            <p className="text-sm text-[#4A3C36] leading-relaxed">
              {item.description}
            </p>

            {/* Bibliographic Metadata Record */}
            <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-4 space-y-2.5 text-xs">
              <h3 className="font-bold uppercase tracking-wider text-[11px] text-[#88766E]">
                Deskripsi Bibliografi & Metadata Arsip
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-start gap-2">
                  <User className="w-3.5 h-3.5 text-[#6B5850] mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[#88766E]">Pembuat / Fotografer</span>
                    <span className="font-semibold text-[#4A3C36]">{item.creator}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#6B5850] mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[#88766E]">Tahun / Kurun Waktu</span>
                    <span className="font-semibold text-[#4A3C36]">{item.yearLabel}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#6B5850] mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[#88766E]">Lokasi</span>
                    <span className="font-semibold text-[#4A3C36]">{item.location}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Hash className="w-3.5 h-3.5 text-[#6B5850] mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[#88766E]">Nomor Panggil Arsip</span>
                    <span className="font-mono-code font-bold text-[#4A3C36]">
                      {item.callNumber}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2 sm:col-span-2">
                  <Archive className="w-3.5 h-3.5 text-[#6B5850] mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[#88766E]">Sumber / Koleksi Arsip</span>
                    <span className="font-semibold text-[#4A3C36]">{item.sourceArchive}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2 sm:col-span-2">
                  <FileCheck2 className="w-3.5 h-3.5 text-[#6B5850] mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[#88766E]">Hak Cipta & Lisensi</span>
                    <span className="font-semibold text-[#234730]">{item.rights}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#D7E6DC]">
                <span className="block text-[10px] text-[#88766E] mb-0.5">
                  Catatan Bibliografi
                </span>
                <p className="text-xs text-[#6B5850] leading-relaxed">
                  {item.bibliographicNotes}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              {isAdmin && (
                <Link
                  href={`/admin?tab=galeri&editgal=${item.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold hover:brightness-95 transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit di Admin
                </Link>
              )}

              <Link
                href={`/tanya-pustakawan?topik=${encodeURIComponent(
                  `Tanya tentang koleksi galeri "${item.title}" (${item.callNumber})`
                )}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
              >
                <MessageCircleQuestion className="w-4 h-4 text-[#AEDDBB]" />
                Tanya Pustakawan
              </Link>

              <button
                type="button"
                onClick={() => {
                  setReportOpen((prev) => !prev);
                  setReportSent(false);
                  setReportError(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#D7E6DC] bg-white text-xs font-bold text-[#6B5850] hover:bg-[#FBECE9] hover:text-[#A64438] transition cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Laporkan Masalah
              </button>
            </div>

            {reportOpen && (
              <form
                onSubmit={handleSendReport}
                className="rounded-2xl bg-[#FBECE9]/60 border border-[#E5B5AE] p-4 space-y-2.5"
              >
                {reportSent ? (
                  <p className="text-xs font-bold text-[#234730]">
                    Laporan Anda telah dikirim ke Admin Kicchiev. Terima kasih!
                  </p>
                ) : (
                  <>
                    <label className="block text-xs font-bold text-[#A64438]">
                      Laporkan kekeliruan metadata, kredit, atau masalah citra:
                    </label>
                    {reportError && (
                      <p className="text-xs font-semibold text-[#A64438] bg-white/90 border border-[#E5B5AE] rounded-lg px-2.5 py-1.5">
                        {reportError}
                      </p>
                    )}
                    <textarea
                      rows={2}
                      required
                      value={reportMsg}
                      onChange={(e) => setReportMsg(e.target.value)}
                      placeholder="Jelaskan detail laporan Anda..."
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5B5AE] text-xs text-[#4A3C36]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#A64438] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
                    >
                      Kirim Laporan ke Admin
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function GaleriInner({
  initialQ,
  initialEra,
  initialMedia,
}: {
  initialQ: string;
  initialEra: EraFilter;
  initialMedia: MediaFilter;
}) {
  const { galleryItems, galleryCategories, isAdmin } = useLibrary();

  const [query, setQuery] = useState(initialQ);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>(initialMedia);
  const [eraFilter, setEraFilter] = useState<EraFilter>(initialEra);
  const [category, setCategory] = useState("Semua");
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);

  const filteredItems = useMemo(() => {
    let list = searchGalleryItems(galleryItems, query);
    if (mediaFilter !== "semua") {
      list = list.filter((i) => i.mediaType === mediaFilter);
    }
    if (eraFilter !== "semua") {
      list = list.filter((i) => i.era === eraFilter);
    }
    if (category !== "Semua") {
      list = list.filter((i) => i.category === category);
    }
    return [...list].sort((a, b) => b.createdAt - a.createdAt);
  }, [galleryItems, query, mediaFilter, eraFilter, category]);

  const handleReset = () => {
    setQuery("");
    setMediaFilter("semua");
    setEraFilter("semua");
    setCategory("Semua");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
            <Camera className="w-3.5 h-3.5" />
            Koleksi Visual & Arsip Citra Diam
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3C36]">
            Katalog Gallery Kicchiev
          </h1>
          <p className="text-sm text-[#88766E] max-w-2xl">
            Eksplorasi foto, gambar ilustrasi, dan citra diam terbaru maupun
            bersejarah lengkap dengan deskripsi bibliografi dan catatan arsipnya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="text-xs font-semibold text-[#234730] bg-[#AEDDBB]/55 border border-[#84BE96] px-4 py-2 rounded-full">
            <strong>{filteredItems.length}</strong> dari {galleryItems.length} item
          </div>
          {isAdmin && (
            <Link
              href="/admin?tab=galeri"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#AEDDBB]" />
              Tambah Koleksi Galeri
            </Link>
          )}
        </div>
      </div>

      {/* Filter Box */}
      <div className="rounded-3xl bg-white border border-[#D7E6DC] p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 relative flex items-center">
            <Search className="w-4 h-4 text-[#88766E] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul foto/citra, fotografer, lokasi, nomor arsip..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm text-[#4A3C36] placeholder:text-[#88766E] focus:outline-none focus:border-[#6B5850] focus:ring-2 focus:ring-[#AEDDBB]"
            />
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#88766E] shrink-0" />
            <select
              value={mediaFilter}
              onChange={(e) => setMediaFilter(e.target.value as MediaFilter)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm font-medium text-[#4A3C36]"
              aria-label="Filter jenis media visual"
            >
              <option value="semua">Semua Jenis Media</option>
              <option value="foto">Foto</option>
              <option value="gambar">Gambar / Ilustrasi</option>
              <option value="citra-diam">Citra Diam</option>
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#88766E] shrink-0" />
            <select
              value={eraFilter}
              onChange={(e) => setEraFilter(e.target.value as EraFilter)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] text-sm font-medium text-[#4A3C36]"
              aria-label="Filter kurun waktu"
            >
              <option value="semua">Semua Kurun Waktu</option>
              <option value="bersejarah">Arsip Bersejarah</option>
              <option value="terbaru">Dokumentasi Terbaru</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {galleryCategories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#AEDDBB] border border-[#84BE96] text-[#234730]"
                    : "bg-[#F7FBF8] border border-[#D7E6DC] text-[#6B5850] hover:bg-[#EDF6EF]"
                }`}
              >
                {cat}
              </button>
            );
          })}

          {(query ||
            mediaFilter !== "semua" ||
            eraFilter !== "semua" ||
            category !== "Semua") && (
            <button
              type="button"
              onClick={handleReset}
              className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-xs font-semibold hover:bg-[#4A3C36] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Gallery Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#D7E6DC] p-12 text-center space-y-3">
          <p className="font-display text-xl font-bold text-[#4A3C36]">
            Tidak ada item galeri yang cocok
          </p>
          <p className="text-sm text-[#88766E]">
            Ubah kata kunci atau filter jenis media dan era.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6B5850] text-[#F7FBF8] text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Tampilkan Semua Galeri
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedItem(item)}
              className="group text-left rounded-3xl bg-white border border-[#D7E6DC] overflow-hidden shadow-xs hover:shadow-lg hover:border-[#6B5850]/50 transition-all flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <GalleryArtwork
                  item={item}
                  className="group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                      item.era === "bersejarah"
                        ? "bg-[#4A3C36]/90 text-[#EADFCB]"
                        : "bg-[#AEDDBB] text-[#234730]"
                    }`}
                  >
                    {item.era === "bersejarah" ? "Bersejarah" : "Terbaru"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-[#4A3C36] shadow-xs">
                    {item.mediaType === "citra-diam"
                      ? "Citra Diam"
                      : item.mediaType === "foto"
                      ? "Foto"
                      : "Gambar"}
                  </span>
                </div>
                <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-black/55 text-white font-mono-code text-[10px]">
                  {item.yearLabel}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#88766E]">
                    <span className="font-semibold truncate">{item.category}</span>
                    <span className="font-mono-code shrink-0">{item.callNumber}</span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#4A3C36] leading-snug line-clamp-2 group-hover:underline">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#6B5850] line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#D7E6DC]/80 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#88766E] truncate">{item.creator}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#234730] bg-[#EDF6EF] border border-[#D7E6DC] px-2.5 py-1 rounded-full shrink-0">
                    <Sparkles className="w-3 h-3" />
                    Bibliografi
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedItem && (
        <GalleryDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}

function GaleriContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const eraParam = searchParams.get("era");
  const initialEra: EraFilter =
    eraParam === "bersejarah" || eraParam === "terbaru" ? eraParam : "semua";
  const mediaParam = searchParams.get("media");
  const initialMedia: MediaFilter =
    mediaParam === "foto" ||
    mediaParam === "gambar" ||
    mediaParam === "citra-diam"
      ? mediaParam
      : "semua";

  return (
    <GaleriInner
      key={searchParams.toString()}
      initialQ={initialQ}
      initialEra={initialEra}
      initialMedia={initialMedia}
    />
  );
}

export default function GaleriPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-[#88766E]">
          Memuat Katalog Galeri...
        </div>
      }
    >
      <GaleriContent />
    </Suspense>
  );
}
