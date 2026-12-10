import Link from 'next/link';
import { Compass, Home, ShoppingBag } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#090B10] text-[#F4F2EC] flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#11151E] p-8 text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E5B95C]/10 border border-[#E5B95C]/30 text-[#E5B95C]">
          <Compass className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#F4F2EC]">Halaman Tidak Ditemukan (404)</h1>
          <p className="text-sm text-[#9CA6BA] leading-relaxed">
            Tautan yang Anda buka tidak tersedia atau pesanan tidak ditemukan di sistem Apiao Boost.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#181E2B] hover:bg-white/[0.08] text-[#F4F2EC] font-semibold py-2.5 px-4 text-sm transition-colors"
          >
            <Home className="h-4 w-4" />
            Beranda
          </Link>
          <Link
            href="/dashboard"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] text-[#090B10] font-bold py-2.5 px-4 text-sm transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            Buka Katalog
          </Link>
        </div>
      </div>
    </div>
  );
}
