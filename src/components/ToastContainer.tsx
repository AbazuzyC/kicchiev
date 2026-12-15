"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";

export function ToastContainer() {
  const { toasts, dismissToast } = useLibrary();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneStyles =
          toast.tone === "mint"
            ? "bg-[#AEDDBB] border-[#84BE96] text-[#234730]"
            : toast.tone === "alert"
            ? "bg-[#FBECE9] border-[#E5B5AE] text-[#A64438]"
            : "bg-[#6B5850] border-[#4A3C36] text-[#F7FBF8]";

        const Icon =
          toast.tone === "mint"
            ? CheckCircle2
            : toast.tone === "alert"
            ? AlertCircle
            : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-lg transition-all ${toneStyles}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded-full hover:bg-black/10 transition cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
