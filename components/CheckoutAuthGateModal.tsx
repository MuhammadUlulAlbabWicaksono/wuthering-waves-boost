"use client";

import { useEffect } from "react";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { ShieldCheck, X } from "lucide-react";

export default function CheckoutAuthGateModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleLogin = () => {
    const callbackUrl = typeof window !== "undefined" ? window.location.href : "/dashboard";
    signIn("google", { callbackUrl });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-auth-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl overflow-hidden relative">
        <button
          type="button"
          aria-label="Tutup dialog login checkout"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="bg-slate-950/70 border-b border-slate-800 px-6 py-6 flex flex-col items-center gap-2.5">
          <Image
            src="/apiao-boost-logo.svg"
            alt="Apiao Boost Logo"
            width={150}
            height={38}
            className="h-9 w-auto object-contain"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verifikasi Pembeli Apiao Boost
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-1.5 text-center">
            <h3 id="checkout-auth-gate-title" className="text-lg font-bold text-white">
              Masuk untuk Melanjutkan Pesanan
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Demi menjaga keaslian pembeli serta melindungi privasi invoice Anda, setiap pemesanan di{" "}
              <strong className="text-white">Apiao Boost</strong> wajib terhubung ke akun Google.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/30 px-3.5 py-2.5 text-[11px] text-emerald-200 leading-relaxed">
            Pilihan layanan, isi keranjang, dan informasi form yang sudah Anda ketik tetap{" "}
            <strong>tersimpan otomatis di browser</strong> — setelah masuk, Anda bisa langsung melanjutkan pembayaran.
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold py-3 px-4 text-sm flex items-center justify-center gap-2.5 shadow-lg transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              Masuk dengan Google &amp; Lanjutkan
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-slate-300 font-semibold py-2.5 text-xs transition-colors"
            >
              Kembali ke Katalog
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
