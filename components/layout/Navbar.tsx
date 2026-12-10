"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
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
  const pathname = usePathname();
  const isLandingPage = pathname === "/";
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isLoginOpen && !isSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsLoginOpen(false);
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLoginOpen, isSidebarOpen]);

  const brandTextClass =
    "text-xl font-bold tracking-tight text-slate-100 hidden sm:block whitespace-nowrap";

  let logoTarget = "/";
  if (pathname === "/dashboard/planner") {
    logoTarget = "/dashboard";
  } else if (pathname === "/dashboard") {
    logoTarget = "/";
  }

  return (
    <>
      {/* ─── TASKBAR UTAMA (TOP NAVBAR) ─── */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-slate-950/70 border-b border-slate-800/50 text-white h-16 flex items-center px-4 md:px-8 justify-between">
        {/* Kiri: Menu & Logo */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Buka menu kategori layanan"
            aria-expanded={isSidebarOpen}
            onClick={() => setIsSidebarOpen(true)}
            className="p-1.5 rounded-md hover:bg-white/10 transition-colors"
          >
            <Menu className="h-6 w-6 text-white" />
          </button>
          <Link href={logoTarget} className="flex items-center gap-x-3 z-50">
            <Image
              src="/apiao-boost-logo.svg"
              alt="Apiao Boost Logo"
              width={150}
              height={38}
              className="object-contain shrink-0 h-8 w-auto"
              priority
            />
            {isLandingPage && !prefersReducedMotion ? (
              <motion.div
                className={brandTextClass}
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0% 0 0)" }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              >
                Apiao Boost
              </motion.div>
            ) : (
              <span className={brandTextClass}>Apiao Boost</span>
            )}
          </Link>
        </div>

        {/* Kanan: Tombol Aksi */}
        <div className="flex items-center gap-3 md:gap-5">
          {status === "authenticated" && session?.user?.role === "ADMIN" && (
            <Link
              href="/admin/orders"
              className="hidden md:flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin</span>
            </Link>
          )}
          {status === "authenticated" &&
            (session?.user?.role === "BOOSTER" || (session?.user?.role === "ADMIN" && session?.user?.boosterId)) && (
              <Link
                href="/booster"
                className="hidden md:flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
              >
                <Swords className="h-4 w-4 shrink-0" />
                <span>Portal Booster</span>
              </Link>
            )}
          {status === "authenticated" && session?.user && (
            <Link
              href="/pesanan-saya"
              className="hidden sm:flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:text-cyan-300 transition-colors"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span>Pesanan Saya</span>
            </Link>
          )}
          <Link
            href="/lacak-pesanan"
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:text-cyan-300 transition-colors"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span>Lacak Pesanan</span>
          </Link>

          {status === "authenticated" && session?.user ? (
            <div className="flex items-center gap-2 sm:gap-3 bg-[#1a3a5f] rounded-full pl-1.5 pr-1.5 py-1 border border-[#2a4a6f]">
              <div className="flex items-center gap-2">
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    className="h-7 w-7 rounded-full border border-blue-400 object-cover"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white border border-blue-400">
                    {session.user.name?.[0]?.toUpperCase() || "U"}
                  </div>
                )}
                <span className="hidden sm:inline text-sm font-semibold text-white pr-1 max-w-[140px] truncate">
                  {session.user.name}
                </span>
              </div>
              <button
                type="button"
                aria-label="Keluar dari akun"
                onClick={() => signOut()}
                className="p-1.5 rounded-full hover:bg-red-500/20 text-zinc-300 hover:text-red-400 transition-colors"
                title="Keluar"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsLoginOpen(true)}
              className="flex items-center gap-2 bg-yellow-500 text-black px-4 py-1.5 rounded-full text-sm font-bold hover:bg-yellow-400 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">Masuk</span>
            </button>
          )}
        </div>
      </nav>

      {/* ─── OVERLAY SIDEBAR ─── */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ─── SIDEBAR / DRAWER MENU (Kategori Joki) ─── */}
      <aside
        aria-label="Kategori Layanan Joki"
        className={`fixed top-0 left-0 h-full w-72 bg-[#0d2745] text-white z-50 transform transition-transform duration-300 shadow-2xl ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#1a3a5f]">
          <span className="font-bold text-lg text-white">Kategori Joki</span>
          <button
            type="button"
            aria-label="Tutup menu kategori"
            onClick={() => setIsSidebarOpen(false)}
            className="p-1 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-2 mt-6 px-4 overflow-y-auto">
          <Link
            href="/dashboard?tab=eksplorasi"
            className="flex items-center gap-3 p-3 rounded-md hover:bg-blue-900 text-zinc-200 hover:text-white transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Map className="h-5 w-5" />
            <span>Eksplorasi Map</span>
          </Link>
          <Link
            href="/dashboard?tab=quest"
            className="flex items-center gap-3 p-3 rounded-md hover:bg-blue-900 text-zinc-200 hover:text-white transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <BookOpen className="h-5 w-5" />
            <span>Penyelesaian Quest</span>
          </Link>
          <Link
            href="/dashboard?tab=build"
            className="flex items-center gap-3 p-3 rounded-md hover:bg-blue-900 text-zinc-200 hover:text-white transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Hammer className="h-5 w-5" />
            <span>Build Karakter</span>
          </Link>
          <Link
            href="/dashboard?tab=endgame"
            className="flex items-center gap-3 p-3 rounded-md hover:bg-blue-900 text-zinc-200 hover:text-white transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Trophy className="h-5 w-5" />
            <span>End-Game</span>
          </Link>
          <Link
            href="/dashboard?tab=maintenance"
            className="flex items-center gap-3 p-3 rounded-md hover:bg-blue-900 text-zinc-200 hover:text-white transition-colors"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Calendar className="h-5 w-5" />
            <span>Maintenance Akun</span>
          </Link>
          {status === "authenticated" && session?.user && (
            <>
              <Link
                href="/pesanan-saya"
                className="mt-2 flex items-center gap-3 p-3 rounded-md border border-cyan-500/20 bg-cyan-950/30 hover:bg-cyan-900/40 text-cyan-200 hover:text-white transition-colors"
                onClick={() => setIsSidebarOpen(false)}
              >
                <ShoppingBag className="h-5 w-5" />
                <span>Pesanan Saya</span>
              </Link>
              {(session.user.role === "BOOSTER" || (session.user.role === "ADMIN" && session.user.boosterId)) && (
                <Link
                  href="/booster"
                  className="flex items-center gap-3 p-3 rounded-md border border-emerald-500/20 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-200 hover:text-white transition-colors"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <Swords className="h-5 w-5" />
                  <span>Portal Booster</span>
                </Link>
              )}
              {session.user.role === "ADMIN" && (
                <Link
                  href="/admin/orders"
                  className="flex items-center gap-3 p-3 rounded-md border border-amber-500/20 bg-amber-950/30 hover:bg-amber-900/40 text-amber-200 hover:text-white transition-colors"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <ShieldCheck className="h-5 w-5" />
                  <span>Panel Admin</span>
                </Link>
              )}
            </>
          )}
        </div>
      </aside>

      {/* ─── MODAL: LOGIN GOOGLE ─── */}
      {isLoginOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="navbar-login-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md bg-[#0d2745] border border-[#1a3a5f] rounded-2xl shadow-2xl overflow-hidden flex flex-col relative">
            <button
              type="button"
              aria-label="Tutup dialog masuk"
              onClick={() => setIsLoginOpen(false)}
              className="absolute top-4 right-4 text-zinc-300 hover:text-white z-10 p-1 rounded-md hover:bg-white/10 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="bg-slate-950/60 border-b border-[#1a3a5f] px-6 py-8 flex flex-col items-center justify-center gap-3">
              <Image
                src="/apiao-boost-logo.svg"
                alt="Apiao Boost Logo"
                width={160}
                height={42}
                className="h-10 w-auto object-contain"
              />
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300">
                <ShieldCheck className="h-4 w-4" />
                Autentikasi Resmi Apiao Boost
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="text-center space-y-2">
                <h2 id="navbar-login-title" className="font-bold text-white text-lg leading-snug">
                  Masuk ke <span className="text-yellow-400">Apiao Boost</span>
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Gunakan akun Google Anda untuk memesan layanan joki, memantau riwayat pesanan, dan menjaga privasi invoice Anda di Apiao Boost.
                </p>
              </div>

              <button
                type="button"
                onClick={() => signIn("google")}
                className="w-full bg-white hover:bg-gray-100 text-black font-semibold rounded-full py-2.5 px-4 flex justify-center items-center gap-2.5 transition-colors shadow-md"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Masuk dengan Google
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
