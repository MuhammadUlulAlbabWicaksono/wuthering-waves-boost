'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[Apiao Boost Error Boundary]:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#090B10] text-[#F4F2EC] flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#11151E] p-8 text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 border border-red-500/25 text-red-400">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-[#F4F2EC]">Terjadi Gangguan Sementara</h1>
          <p className="text-sm text-[#9CA6BA] leading-relaxed">
            Maaf, halaman Apiao Boost mengalami kendala saat memuat data. Silakan coba muat ulang beberapa saat lagi.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-[#667085] pt-1">
              Kode Referensi: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => retry()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] text-[#090B10] font-bold py-2.5 px-4 text-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Coba Lagi
          </button>
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#181E2B] hover:bg-white/[0.08] text-[#F4F2EC] font-semibold py-2.5 px-4 text-sm transition-colors"
          >
            <Home className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
