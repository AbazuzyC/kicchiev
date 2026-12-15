"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Moon,
  ScrollText,
  Sun,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

type ReaderTheme = "cream" | "light" | "dark";
type ViewMode = "single" | "scroll";

interface PdfViewerProps {
  pdfUrl: string;
  title: string;
}

interface PdfDocLike {
  numPages: number;
  getPage: (num: number) => Promise<PdfPageLike>;
  cleanup?: () => Promise<void>;
  destroy?: () => Promise<void>;
}

interface PdfPageLike {
  getViewport: (opts: { scale: number }) => { width: number; height: number };
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
    transform?: number[];
  }) => { promise: Promise<void>; cancel: () => void };
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  scale,
}: {
  pdfDoc: PdfDocLike;
  pageNumber: number;
  scale: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let activeRenderTask: { promise: Promise<void>; cancel: () => void } | null = null;

    async function render() {
      setRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;
        activeRenderTask = page.render({
          canvasContext: context,
          viewport,
          transform,
        });
        await activeRenderTask.promise;
      } catch (err) {
        // Ignore expected render cancellation when zooming/paging rapidly
        if (err && typeof err === "object" && "name" in err && err.name === "RenderingCancelledException") {
          return;
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    render();

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // Ignore cancel error
        }
      }
    };
  }, [pdfDoc, pageNumber, scale]);

  return (
    <div className="relative inline-block shadow-xl rounded-lg overflow-hidden border border-[#694A47]/20 bg-[#FFF8EF]">
      <canvas ref={canvasRef} className="block max-w-full h-auto" />
      {rendering && (
        <div className="absolute inset-0 bg-[#FFF0DE]/50 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#694A47]" />
        </div>
      )}
    </div>
  );
}

export function PdfViewer({ pdfUrl, title }: PdfViewerProps) {
  const [pdfDoc, setPdfDoc] = useState<PdfDocLike | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [scale, setScale] = useState(1.1);
  const [theme, setTheme] = useState<ReaderTheme>("cream");
  const [viewMode, setViewMode] = useState<ViewMode>("single");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let activeTask: { destroy: () => Promise<void> } | null = null;

    async function loadPdf() {
      setLoading(true);
      setError(null);
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjs.getDocument({ url: pdfUrl });
        activeTask = loadingTask;
        const doc = (await loadingTask.promise) as unknown as PdfDocLike;
        if (cancelled) {
          loadingTask.destroy().catch(() => {});
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage(1);
        setPageInput("1");
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat dokumen PDF. Silakan muat ulang halaman."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
      if (activeTask) {
        activeTask.destroy().catch(() => {});
      }
    };
  }, [pdfUrl]);

  const goToPage = (target: number) => {
    if (numPages <= 0) return;
    const clamped = Math.max(1, Math.min(numPages, target));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
  };

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed) && numPages > 0) {
      goToPage(parsed);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const backdropClass = {
    cream: "bg-[#F2DEC6]/75",
    light: "bg-neutral-200",
    dark: "bg-[#2C201F]",
  }[theme];

  return (
    <div className="rounded-3xl border border-[#E3CBB1] bg-[#FFF8EF] overflow-hidden shadow-lg">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#FFF0DE] border-b border-[#E3CBB1]">
        {/* Page controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={viewMode === "scroll" || currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            className="p-2 rounded-xl border border-[#E3CBB1] bg-[#FFF8EF] text-[#694A47] disabled:opacity-40 hover:bg-[#D0F8FF] transition cursor-pointer disabled:cursor-not-allowed"
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form onSubmit={handlePageJump} className="flex items-center gap-1.5 text-xs">
            <span className="text-[#8A6A66] hidden sm:inline">Hal.</span>
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              disabled={viewMode === "scroll"}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-11 py-1 text-center rounded-lg border border-[#E3CBB1] bg-[#FFF8EF] font-mono-code font-bold text-[#4A3230] disabled:opacity-50"
              aria-label="Nomor halaman"
            />
            <span className="font-mono-code text-[#694A47] font-semibold">
              / {numPages || "-"}
            </span>
          </form>

          <button
            type="button"
            disabled={viewMode === "scroll" || currentPage >= numPages}
            onClick={() => goToPage(currentPage + 1)}
            className="p-2 rounded-xl border border-[#E3CBB1] bg-[#FFF8EF] text-[#694A47] disabled:opacity-40 hover:bg-[#D0F8FF] transition cursor-pointer disabled:cursor-not-allowed"
            aria-label="Halaman berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* View mode + Zoom + Theme */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View mode toggle */}
          <div className="inline-flex rounded-xl border border-[#E3CBB1] bg-[#FFF8EF] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("single")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "single"
                  ? "bg-[#D0F8FF] text-[#1E5B63]"
                  : "text-[#694A47]"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Per Halaman
            </button>
            <button
              type="button"
              onClick={() => setViewMode("scroll")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "scroll"
                  ? "bg-[#D0F8FF] text-[#1E5B63]"
                  : "text-[#694A47]"
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              Gulir Semua
            </button>
          </div>

          {/* Zoom controls */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#E3CBB1] bg-[#FFF8EF] px-2 py-1">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.15).toFixed(2))))}
              className="p-1 rounded-md text-[#694A47] hover:bg-[#F2DEC6] cursor-pointer"
              aria-label="Perkecil zoom"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-code text-xs font-bold text-[#4A3230] min-w-11 text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(1.75, Number((s + 0.15).toFixed(2))))}
              className="p-1 rounded-md text-[#694A47] hover:bg-[#F2DEC6] cursor-pointer"
              aria-label="Perbesar zoom"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Theme switcher */}
          <div className="inline-flex rounded-xl border border-[#E3CBB1] bg-[#FFF8EF] p-0.5">
            <button
              type="button"
              onClick={() => setTheme("cream")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                theme === "cream"
                  ? "bg-[#694A47] text-[#FFF0DE]"
                  : "text-[#694A47]"
              }`}
            >
              Krem
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                theme === "light"
                  ? "bg-[#694A47] text-[#FFF0DE]"
                  : "text-[#694A47]"
              }`}
              title="Latar Terang"
            >
              <Sun className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                theme === "dark"
                  ? "bg-[#694A47] text-[#FFF0DE]"
                  : "text-[#694A47]"
              }`}
              title="Latar Gelap"
            >
              <Moon className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        className={`min-h-[600px] max-h-[78vh] overflow-auto p-4 sm:p-8 flex flex-col items-center gap-6 transition-colors ${backdropClass}`}
        aria-label={`Pembaca PDF untuk ${title}`}
      >
        {loading && (
          <div className="my-auto flex flex-col items-center gap-3 text-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#694A47]" />
            <p className="text-sm font-semibold text-[#694A47]">
              Menyiapkan halaman PDF “{title}”...
            </p>
          </div>
        )}

        {error && !loading && (
          <div className="my-auto max-w-md rounded-2xl bg-[#FCE8E4] border border-[#E0A79E] p-6 text-center space-y-2">
            <p className="font-bold text-[#B84A39]">Gagal Memuat PDF</p>
            <p className="text-xs text-[#694A47]">{error}</p>
          </div>
        )}

        {!loading && !error && pdfDoc && (
          <>
            {viewMode === "single" ? (
              <PdfPageCanvas
                pdfDoc={pdfDoc}
                pageNumber={currentPage}
                scale={scale}
              />
            ) : (
              Array.from({ length: numPages }, (_, idx) => idx + 1).map((pg) => (
                <div key={pg} className="flex flex-col items-center gap-1.5">
                  <PdfPageCanvas pdfDoc={pdfDoc} pageNumber={pg} scale={scale} />
                  <span
                    className={`text-[11px] font-mono-code ${
                      theme === "dark" ? "text-[#FFF0DE]/70" : "text-[#8A6A66]"
                    }`}
                  >
                    Halaman {pg} dari {numPages}
                  </span>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
