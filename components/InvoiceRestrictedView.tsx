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
    <div className="min-h-screen bg-[#090B10] px-4 pt-28 pb-16 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#11151E] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E5B95C]/30 bg-[#E5B95C]/10 text-[#E5B95C]">
          <Lock className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#F4F2EC]">
            {mode === "unauthenticated" ? "Masuk untuk Membuka Invoice" : "Akses Invoice Dibatasi"}
          </h1>
          <p className="text-xs text-[#9CA6BA] leading-relaxed">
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
              className="w-full min-h-[44px] rounded-xl bg-[#E5B95C] hover:bg-[#EED08B] text-[#090B10] font-semibold py-3 px-4 text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              Masuk dengan Google
            </button>
          ) : (
            <>
              <Link
                href="/pesanan-saya"
                className="w-full min-h-[44px] rounded-xl bg-[#E5B95C] hover:bg-[#EED08B] text-[#090B10] font-semibold py-2.5 px-4 text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                Ke Pesanan Saya
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: `/invoice/${orderId}` })}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#181E2B] hover:border-white/20 text-[#F4F2EC] font-medium py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Ganti Akun Google
              </button>
            </>
          )}

          <Link
            href={`/lacak-pesanan?id=${orderId}`}
            className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#090B10] hover:border-white/20 text-[#9CA6BA] hover:text-[#F4F2EC] font-medium py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2 transition-colors"
          >
            <FileText className="h-3.5 w-3.5 text-[#2DD4BF]" />
            Pantau Status Publik di Lacak Pesanan
          </Link>
        </div>
      </div>
    </div>
  );
}
