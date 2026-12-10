"use client";

import { signIn } from "next-auth/react";
import { LogIn, ShoppingBag } from "lucide-react";

export function PesananSayaLoginPrompt() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-2xl space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-white">Riwayat Pesanan Saya</h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          Masuk dengan akun Google Anda untuk melihat seluruh riwayat pesanan, tagihan, dan progres joki{" "}
          <strong className="text-slate-200">Apiao Boost</strong> secara otomatis tanpa perlu menyimpan No Invoice manual.
        </p>
        <button
          type="button"
          onClick={() => signIn("google", { callbackUrl: "/pesanan-saya" })}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-3 text-sm transition-colors"
        >
          <LogIn className="h-4 w-4" />
          Masuk dengan Google
        </button>
      </div>
    </div>
  );
}
