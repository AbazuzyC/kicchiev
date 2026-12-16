import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { LibraryProvider } from "@/context/LibraryContext";
import { AppShell } from "@/components/AppShell";
import { ToastContainer } from "@/components/ToastContainer";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fraunces",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Kicchiev — Perpustakaan Digital",
  description:
    "Katalog perpustakaan digital Kicchiev dengan multi-eksemplar, antrean otomatis, pembaca PDF, versi audiobook, batas pinjam 7 hari, dan ulasan pembaca.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7FBF8] text-[#6B5850]">
        <LibraryProvider>
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#F7FBF8] flex flex-col">
                <header className="h-16 bg-[#F7FBF8] border-b border-[#D7E6DC]" />
              </div>
            }
          >
            <AppShell>{children}</AppShell>
          </Suspense>
          <ToastContainer />
        </LibraryProvider>
      </body>
    </html>
  );
}
