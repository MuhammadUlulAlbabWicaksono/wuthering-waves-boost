"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { signIn, useSession, signOut } from "next-auth/react";
import {
  Menu,
  X,
  Map,
  Calendar,
  BookOpen,
  Hammer,
  Trophy,
  FileText,
  LogIn,
  LogOut,
  ShieldCheck,
  ShoppingBag,
  Swords,
} from "lucide-react";

export default function Navbar() {
  const { data: session, status } = useSession();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    requestAnimationFrame(() => {
      menuTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!isLoginOpen && !isSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isSidebarOpen) closeSidebar();
        setIsLoginOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLoginOpen, isSidebarOpen, closeSidebar]);

  let logoTarget = "/";
  if (pathname === "/dashboard/planner") {
    logoTarget = "/dashboard";
  } else if (pathname === "/dashboard") {
    logoTarget = "/";
  }

  return (
    <>
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-[#090B10]/85 border-b border-white/[0.08] text-[#F4F2EC] h-16 flex items-center px-3 sm:px-4 md:px-8 justify-between">
        {/* Kiri: Menu & Logo */}
        <div className="flex items-center gap-1 sm:gap-3">
          <button
            ref={menuTriggerRef}
            type="button"
            aria-label="Buka menu kategori layanan"
            aria-expanded={isSidebarOpen}
            onClick={() => setIsSidebarOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#9CA6BA] hover:bg-white/[0.06] hover:text-[#F4F2EC] transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href={logoTarget} className="flex items-center z-50 shrink-0">
            <Image
              src="/apiao-boost-logo.svg"
              alt="Apiao Boost"
              width={735}
              height={140}
              className="h-auto w-28 min-[380px]:w-32 sm:w-40"
              priority
            />
          </Link>
        </div>

        {/* Kanan: Navigasi & Akun */}
        <div className="flex items-center gap-1 sm:gap-4">
          {status === "authenticated" && session?.user?.role === "ADMIN" && (
            <Link
              href="/admin/orders"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#D1A450] hover:bg-[#D1A450]/10 transition-colors"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin</span>
            </Link>
          )}
          {status === "authenticated" &&
            (session?.user?.role === "BOOSTER" || (session?.user?.role === "ADMIN" && session?.user?.boosterId)) && (
              <Link
                href="/booster"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/10 transition-colors"
              >
                <Swords className="h-4 w-4 shrink-0" />
                <span>Portal Booster</span>
              </Link>
            )}
          {status === "authenticated" && session?.user && (
            <Link
              href="/pesanan-saya"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-medium text-[#9CA6BA] hover:text-[#F4F2EC] transition-colors"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span>Pesanan Saya</span>
            </Link>
          )}
          <Link
            href="/lacak-pesanan"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-2 text-xs sm:text-sm font-medium text-[#9CA6BA] hover:text-[#F4F2EC] transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Lacak Pesanan</span>
            <span className="sm:hidden">Lacak</span>
          </Link>

          {status === "authenticated" && session?.user ? (
            <div className="flex items-center gap-2 bg-[#11151E] rounded-full pl-1.5 pr-1.5 py-1 border border-white/[0.1]">
              <div className="flex items-center gap-2">
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    className="h-7 w-7 rounded-full border border-[#D1A450]/40 object-cover"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-[#D1A450]/15 flex items-center justify-center text-xs font-bold text-[#D1A450] border border-[#D1A450]/40">
                    {session.user.name?.[0]?.toUpperCase() || "U"}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-semibold text-[#F4F2EC] pr-1 max-w-[130px] truncate">
                  {session.user.name}
                </span>
              </div>
              <button
                type="button"
                aria-label="Keluar dari akun"
                onClick={() => signOut()}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-red-500/15 text-[#9CA6BA] hover:text-red-300 transition-colors cursor-pointer"
                title="Keluar"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsLoginOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#D1A450] hover:bg-[#F2D7A4] active:scale-[0.98] text-[#090B10] px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk</span>
            </button>
          )}
        </div>
      </nav>

      {/* Overlay Sidebar */}
      {isSidebarOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm transition-opacity"
          onClick={closeSidebar}
        />
      )}

      {/* Drawer Kategori */}
      <aside
        aria-label="Kategori Layanan Joki"
        aria-hidden={!isSidebarOpen}
        inert={!isSidebarOpen}
        className={`fixed top-0 left-0 h-full w-72 bg-[#0D1119] border-r border-white/[0.08] text-[#F4F2EC] z-50 transform transition-[transform,visibility] duration-200 ${
          isSidebarOpen
            ? "translate-x-0 visible pointer-events-auto"
            : "-translate-x-full invisible pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <span className="font-semibold text-base tracking-tight text-[#F4F2EC]">Layanan Apiao Boost</span>
          <button
            type="button"
            aria-label="Tutup menu kategori"
            onClick={closeSidebar}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#9CA6BA] hover:bg-white/[0.06] hover:text-[#F4F2EC] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-1.5 mt-4 px-3 overflow-y-auto">
          <Link
            href="/dashboard?tab=eksplorasi"
            className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm text-[#9CA6BA] hover:bg-white/[0.05] hover:text-[#F4F2EC] transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Map className="h-4 w-4 text-[#D1A450]" />
            <span>Eksplorasi Map</span>
          </Link>
          <Link
            href="/dashboard?tab=quest"
            className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm text-[#9CA6BA] hover:bg-white/[0.05] hover:text-[#F4F2EC] transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <BookOpen className="h-4 w-4 text-[#D1A450]" />
            <span>Penyelesaian Quest</span>
          </Link>
          <Link
            href="/dashboard?tab=maintenance"
            className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm text-[#9CA6BA] hover:bg-white/[0.05] hover:text-[#F4F2EC] transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Calendar className="h-4 w-4 text-[#D1A450]" />
            <span>Maintenance Akun</span>
          </Link>
          <Link
            href="/dashboard?tab=build"
            className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm text-[#9CA6BA] hover:bg-white/[0.05] hover:text-[#F4F2EC] transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Hammer className="h-4 w-4 text-[#D1A450]" />
            <span>Build Karakter</span>
          </Link>
          <Link
            href="/dashboard/planner"
            className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm text-[#9CA6BA] hover:bg-white/[0.05] hover:text-[#F4F2EC] transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Trophy className="h-4 w-4 text-[#D1A450]" />
            <span>End-Game Planner</span>
          </Link>

          {status === "authenticated" && session?.user && (
            <div className="mt-3 pt-3 border-t border-white/[0.08] flex flex-col gap-1.5">
              <Link
                href="/pesanan-saya"
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-white/[0.08] bg-[#11151E] text-sm text-[#F4F2EC] hover:border-[#D1A450]/40 transition-colors"
                onClick={() => setIsSidebarOpen(false)}
              >
                <ShoppingBag className="h-4 w-4 text-[#2DD4BF]" />
                <span>Pesanan Saya</span>
              </Link>
              {(session.user.role === "BOOSTER" || (session.user.role === "ADMIN" && session.user.boosterId)) && (
                <Link
                  href="/booster"
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-sm text-[#2DD4BF] hover:bg-[#2DD4BF]/15 transition-colors"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <Swords className="h-4 w-4" />
                  <span>Portal Booster</span>
                </Link>
              )}
              {session.user.role === "ADMIN" && (
                <Link
                  href="/admin/orders"
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-[#D1A450]/25 bg-[#D1A450]/10 text-sm text-[#D1A450] hover:bg-[#D1A450]/15 transition-colors"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Panel Admin</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Modal Login Google */}
      <AnimatePresence>
        {isLoginOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="navbar-login-title"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsLoginOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="w-full max-w-md bg-[#11151E] border border-white/[0.1] rounded-2xl overflow-hidden flex flex-col relative shadow-2xl"
            >
            <button
              type="button"
              aria-label="Tutup dialog masuk"
              onClick={() => setIsLoginOpen(false)}
              className="absolute top-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#9CA6BA] hover:text-[#F4F2EC] hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="bg-[#090B10] border-b border-white/[0.08] px-6 py-7 flex flex-col items-center justify-center gap-3">
              <Image
                src="/apiao-boost-logo.svg"
                alt="Apiao Boost Logo"
                width={735}
                height={140}
                className="h-auto w-40"
              />
            </div>

            <div className="p-6 space-y-5">
              <div className="text-center space-y-2">
                <h2 id="navbar-login-title" className="font-bold text-[#F4F2EC] text-lg tracking-tight">
                  Masuk ke Apiao Boost
                </h2>
                <p className="text-xs text-[#9CA6BA] leading-relaxed">
                  Gunakan akun Google Anda untuk memesan layanan joki, memantau riwayat pesanan, dan menjaga privasi invoice Anda.
                </p>
              </div>

              <button
                type="button"
                onClick={() => signIn("google")}
                className="w-full bg-[#F4F2EC] hover:bg-white text-[#090B10] font-bold rounded-xl py-3 px-4 flex justify-center items-center gap-2.5 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Masuk dengan Google
              </button>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
