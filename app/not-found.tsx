import Link from 'next/link';
import { Compass, Home, ShoppingBag } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-2xl space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Compass className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Error 404</p>
          <h1 className="text-2xl font-bold text-white">Halaman Tidak Ditemukan</h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Tautan yang Anda buka tidak tersedia atau pesanan tidak ditemukan di sistem Apiao Boost.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold py-2.5 px-4 text-sm transition-colors"
          >
            <Home className="h-4 w-4" />
            Beranda
          </Link>
          <Link
            href="/dashboard"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 px-4 text-sm transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            Buka Katalog
          </Link>
        </div>
      </div>
    </div>
  );
}
