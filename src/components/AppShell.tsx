"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  BookMarked,
  Compass,
  Home,
  Images,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  MessageCircleQuestion,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { FloatingLibrarianWidget } from "@/components/FloatingLibrarianWidget";
import { useLibrary } from "@/context/LibraryContext";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

const SIDEBAR_STORAGE_KEY = "kicchiev_sidebar_open";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: string;
  alertBadge?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

function SidebarNavGroups({
  navGroups,
  pathname,
  onNavigate,
  forcedTab,
}: {
  navGroups: NavGroup[];
  pathname: string;
  onNavigate: () => void;
  forcedTab?: string | null;
}) {
  const isLinkActive = (href: string, exact?: boolean) => {
    const cleanPath = href.split("?")[0];
    if (cleanPath === "/admin") {
      if (pathname !== "/admin") return false;
      if (href.includes("tab=notifikasi")) {
        return forcedTab === "notifikasi";
      }
      return forcedTab !== "notifikasi";
    }
    if (cleanPath === "/rak-saya") {
      if (pathname !== "/rak-saya") return false;
      if (href.includes("tab=notifikasi")) {
        return forcedTab === "notifikasi";
      }
      return forcedTab !== "notifikasi";
    }
    if (exact) return pathname === cleanPath;
    return pathname === cleanPath || pathname.startsWith(`${cleanPath}/`);
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      {navGroups.map((group) => (
        <div key={group.title} className="space-y-1.5">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#88766E]">
            {group.title}
          </p>
          <nav className="space-y-1" aria-label={group.title}>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isLinkActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? "bg-[#AEDDBB] text-[#234730] border border-[#84BE96] shadow-xs"
                      : "text-[#6B5850] hover:bg-[#EDF6EF] border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold shrink-0 ${
                        item.alertBadge
                          ? "bg-[#A64438] text-white"
                          : active
                          ? "bg-[#234730] text-[#AEDDBB]"
                          : "bg-white border border-[#D7E6DC] text-[#6B5850]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      ))}
    </div>
  );
}

function SidebarTabAwareNav({
  navGroups,
  pathname,
  onNavigate,
}: {
  navGroups: NavGroup[];
  pathname: string;
  onNavigate: () => void;
}) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  return (
    <SidebarNavGroups
      navGroups={navGroups}
      pathname={pathname}
      onNavigate={onNavigate}
      forcedTab={tabParam}
    />
  );
}

function AppShellSidebar({
  desktopOpen,
  mobileOpen,
  setMobileOpen,
  toggleDesktopSidebar,
}: {
  desktopOpen: boolean;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  toggleDesktopSidebar: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    isAdmin,
    logout,
    books,
    galleryItems,
    librarianTickets,
    unreadNotificationsCount,
  } = useLibrary();

  const waitingTicketsCount = librarianTickets.filter(
    (t) => t.status === "menunggu"
  ).length;

  const navGroups: NavGroup[] = [
    {
      title: "Jelajah Pustaka",
      items: [
        {
          href: "/",
          label: "Beranda",
          icon: Home,
          exact: true,
        },
        {
          href: "/katalog",
          label: "Katalog Buku",
          icon: Compass,
          badge: String(books.length),
        },
        {
          href: "/galeri",
          label: "Galeri",
          icon: Images,
          badge: String(galleryItems.length),
        },
        {
          href: "/peta-3d",
          label: "Jalan-Jalan",
          icon: MapIcon,
          badge: "3D",
        },
      ],
    },
    {
      title: "Layanan & Aktivitas",
      items: [
        {
          href: "/tanya-pustakawan",
          label: "Tanya Pustakawan",
          icon: MessageCircleQuestion,
          badge:
            isAdmin && waitingTicketsCount > 0
              ? String(waitingTicketsCount)
              : undefined,
        },
        ...(isAdmin
          ? [
              {
                href: "/admin",
                label: "Dashboard Admin",
                icon: ShieldCheck,
                exact: true,
              },
              {
                href: "/admin?tab=notifikasi",
                label: "Notifikasi Admin",
                icon: Bell,
                badge:
                  unreadNotificationsCount > 0
                    ? String(unreadNotificationsCount)
                    : undefined,
                alertBadge: unreadNotificationsCount > 0,
              },
            ]
          : [
              {
                href: "/rak-saya",
                label: "Rak Saya",
                icon: BookMarked,
                exact: true,
              },
              ...(currentUser
                ? [
                    {
                      href: "/rak-saya?tab=notifikasi",
                      label: "Notifikasi",
                      icon: Bell,
                      badge:
                        unreadNotificationsCount > 0
                          ? String(unreadNotificationsCount)
                          : undefined,
                      alertBadge: unreadNotificationsCount > 0,
                    },
                  ]
                : []),
            ]),
      ],
    },
  ];

  const renderSidebarInner = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[#F7FBF8] text-[#4A3C36]">
      {/* Sidebar Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#D7E6DC] shrink-0">
        <Link
          href="/"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2 min-w-0"
        >
          <BrandLogo className="w-6 h-6 text-[#6B5850] shrink-0" />
          <div className="min-w-0">
            <span className="font-display font-bold text-base text-[#4A3C36] block leading-none">
              Kicchiev
            </span>
            <span className="text-[10px] font-semibold text-[#88766E]">
              Perpustakaan Digital
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() =>
            isMobile ? setMobileOpen(false) : toggleDesktopSidebar()
          }
          className="p-1 text-[#6B5850] hover:text-[#4A3C36] transition cursor-pointer"
          title="Tutup Sidebar"
          aria-label="Tutup Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <SidebarTabAwareNav
        navGroups={navGroups}
        pathname={pathname}
        onNavigate={() => isMobile && setMobileOpen(false)}
      />

      {/* Sidebar Account Footer */}
      <div className="p-3 border-t border-[#D7E6DC] bg-white/70 shrink-0">
        {currentUser ? (
          <div className="space-y-2.5">
            <Link
              href={isAdmin ? "/admin" : "/rak-saya"}
              onClick={() => isMobile && setMobileOpen(false)}
              className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#D7E6DC] hover:border-[#6B5850]/50 transition"
            >
              <span className="w-8 h-8 rounded-full bg-[#6B5850] text-[#AEDDBB] text-xs font-bold flex items-center justify-center shrink-0">
                {currentUser.avatarInitials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#4A3C36] truncate">
                  {currentUser.name}
                </p>
                <p className="text-[10px] text-[#88766E] truncate">
                  {isAdmin ? "Administrator" : "Anggota Pembaca"}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                if (isMobile) setMobileOpen(false);
                if (pathname.startsWith("/admin")) {
                  router.push("/");
                }
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#FBECE9] text-[#A64438] text-xs font-bold hover:brightness-95 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar Akun
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/masuk"
              onClick={() => isMobile && setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1 py-2 rounded-xl border border-[#D7E6DC] bg-white text-xs font-bold text-[#6B5850] hover:bg-[#EDF6EF]"
            >
              <LogIn className="w-3.5 h-3.5" />
              Masuk
            </Link>
            <Link
              href="/daftar"
              onClick={() => isMobile && setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-[#6B5850] text-xs font-bold text-[#F7FBF8] hover:bg-[#4A3C36]"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#AEDDBB]" />
              Daftar
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen border-r border-[#D7E6DC] transition-all duration-300 overflow-hidden z-30 ${
          desktopOpen ? "w-64 opacity-100" : "w-0 opacity-0 border-r-0"
        }`}
        aria-label="Sidebar Navigasi Kicchiev"
      >
        <div className="w-64 h-full">{renderSidebarInner(false)}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#4A3C36]/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full border-r border-[#D7E6DC] shadow-2xl">
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  // Default open on desktop, closed on mobile; hydrated safely via macrotask
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
        if (saved === "false") {
          setDesktopOpen(false);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const toggleDesktopSidebar = () => {
    setDesktopOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      toggleDesktopSidebar();
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7FBF8]">
      <Suspense
        fallback={
          <aside
            className={`hidden lg:block shrink-0 sticky top-0 h-screen border-r border-[#D7E6DC] bg-[#F7FBF8] ${
              desktopOpen ? "w-64" : "w-0 border-r-0"
            }`}
          />
        }
      >
        <AppShellSidebar
          desktopOpen={desktopOpen}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
          toggleDesktopSidebar={toggleDesktopSidebar}
        />
      </Suspense>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Suspense
          fallback={<header className="h-16 bg-[#F7FBF8] border-b border-[#D7E6DC]" />}
        >
          <Navbar
            sidebarOpen={desktopOpen}
            onToggleSidebar={handleToggleSidebar}
          />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
      </div>

      {/* Floating Librarian Chat Widget for regular users */}
      <Suspense fallback={null}>
        <FloatingLibrarianWidget />
      </Suspense>
    </div>
  );
}
