"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionFooter } from "@/components/ui/motion-footer";

const MOTION_FOOTER_ROUTES = new Set([
  "/",
  "/lacak-pesanan",
  "/syarat-ketentuan",
  "/kebijakan-privasi",
]);

export default function Footer() {
  const pathname = usePathname();

  if (pathname && MOTION_FOOTER_ROUTES.has(pathname)) {
    return <MotionFooter />;
  }

  return (
    <footer className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10] py-10 pb-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 space-y-6">
        <div className="flex flex-col items-start justify-between gap-4 text-sm text-[#9CA6BA] md:flex-row md:items-center">
          <div className="space-y-1">
            <p className="font-semibold text-[#F4F2EC]">Apiao Boost</p>
            <p className="text-xs text-[#9CA6BA]">
              &copy; {new Date().getFullYear()} Apiao Boost. Seluruh hak cipta dilindungi.
            </p>
          </div>
          <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-6 text-xs sm:text-sm">
            <Link href="/dashboard" className="hover:text-[#F4F2EC] transition-colors">
              Katalog Layanan
            </Link>
            <Link href="/lacak-pesanan" className="hover:text-[#F4F2EC] transition-colors">
              Lacak Pesanan
            </Link>
            <Link href="/syarat-ketentuan" className="hover:text-[#F4F2EC] transition-colors">
              Syarat &amp; Ketentuan
            </Link>
            <Link href="/kebijakan-privasi" className="hover:text-[#F4F2EC] transition-colors">
              Kebijakan Privasi
            </Link>
          </nav>
        </div>

        <p className="border-t border-white/[0.06] pt-5 text-[11px] leading-relaxed text-[#667085]">
          Pernyataan Non-Afiliasi: Apiao Boost adalah penyedia jasa independen pihak ketiga dan tidak berafiliasi dengan, disponsori, atau disetujui secara resmi oleh Kuro Games. Seluruh nama game dan merek dagang terkait merupakan milik pemilik masing-masing. Seluruh elemen visual pada situs ini dibuat secara orisinal.
        </p>
      </div>
    </footer>
  );
}
