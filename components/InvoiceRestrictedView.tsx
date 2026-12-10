"use client";

import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { FileText, Lock, LogIn, LogOut, ShoppingBag } from "lucide-react";

export default function InvoiceRestrictedView({
  orderId,
  mode,
  signedInEmail,
}: {
  orderId: string;
  mode: "unauthenticated" | "forbidden";
  signedInEmail?: string | null;
}) {
  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-28 pb-16 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
          <Lock className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-400">
            Perlindungan Privasi Apiao Boost
          </p>
          <h1 className="text-xl font-bold text-white">
            {mode === "unauthenticated" ? "Masuk untuk Membuka Invoice" : "Akses Invoice Dibatasi"}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {mode === "unauthenticated"
              ? "Invoice ini terikat pada akun pelanggan untuk menjaga keamanan link pembayaran dan privasi data akun game. Silakan masuk dengan akun Google yang digunakan saat memesan."
              : `Akun Google Anda (${signedInEmail || "-"}) bukan pemilik invoice ini. Hanya pemilik pesanan, Admin, atau Booster yang ditugaskan yang dapat membuka rincian invoice.`}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {mode === "unauthenticated" ? (
            <button
              type="button"
              onClick={() => signIn("google", { callbackUrl: `/invoice/${orderId}` })}
              className="w-full rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold py-3 px-4 text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md"
            >
              <LogIn className="h-4 w-4" />
              Masuk dengan Google
            </button>
          ) : (
            <>
              <Link
                href="/pesanan-saya"
                className="w-full rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 px-4 text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                Ke Pesanan Saya
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: `/invoice/${orderId}` })}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Ganti Akun Google
              </button>
            </>
          )}

          <Link
            href={`/lacak-pesanan?id=${orderId}`}
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800/80 text-slate-300 font-semibold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2 transition-colors"
          >
            <FileText className="h-3.5 w-3.5 text-cyan-400" />
            Pantau Status Publik di Lacak Pesanan
          </Link>
        </div>
      </div>
    </div>
  );
}
