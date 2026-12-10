import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative z-10 w-full border-t border-white/10 bg-slate-950/90 py-8 pb-24">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-400 md:flex-row">
        <p>&copy; {new Date().getFullYear()} Apiao Boost. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/lacak-pesanan" className="hover:text-white transition-colors">
            Lacak Pesanan
          </Link>
          <Link href="/syarat-ketentuan" className="hover:text-white transition-colors">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/kebijakan-privasi" className="hover:text-white transition-colors">
            Kebijakan Privasi
          </Link>
        </div>
      </div>
    </footer>
  );
}
