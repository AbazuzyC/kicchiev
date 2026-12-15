import type { RatingValue } from "@/types/library";

export const LOAN_DURATION_DAYS = 7;
export const LOAN_DURATION_MS = LOAN_DURATION_DAYS * 24 * 60 * 60 * 1000;

export const RATING_META: Record<
  RatingValue,
  { label: string; prompt: string; defaultHeadline: string }
> = {
  5: {
    label: "Luar Biasa",
    prompt: "Apa bagian paling berkesan yang membuat Anda memberi 5 bintang?",
    defaultHeadline: "Sangat direkomendasikan untuk dibaca",
  },
  4: {
    label: "Sangat Bagus",
    prompt: "Apa kelebihan buku ini, dan hal kecil apa yang bisa lebih baik?",
    defaultHeadline: "Bacaan bermutu dan informatif",
  },
  3: {
    label: "Cukup Baik",
    prompt: "Bagian mana yang menarik dan mana yang terasa kurang?",
    defaultHeadline: "Cukup menarik meski ada beberapa catatan",
  },
  2: {
    label: "Kurang Memuaskan",
    prompt: "Apa yang membuat buku ini kurang sesuai ekspektasi Anda?",
    defaultHeadline: "Kurang sesuai harapan saya",
  },
  1: {
    label: "Perlu Banyak Perbaikan",
    prompt: "Jelaskan kendala utama yang Anda temui saat membaca buku ini.",
    defaultHeadline: "Kurang cocok untuk saya",
  },
};

export function formatRemainingTime(expiresAt: number, now: number = 0): string {
  const diff = expiresAt - now;
  if (diff <= 0) return "Masa pinjam berakhir";

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days >= 1) {
    return `${days} hari ${hours} jam tersisa`;
  }
  if (hours >= 1) {
    return `${hours} jam ${minutes} menit tersisa`;
  }
  return `${minutes}m ${seconds}d tersisa`;
}

export function formatShortDate(timestamp: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
