"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const FOOTER_COLUMNS = [
  {
    title: "Layanan",
    links: [
      { label: "Katalog Layanan", href: "/dashboard" },
      { label: "Eksplorasi Map", href: "/dashboard?tab=eksplorasi" },
      { label: "Build Karakter", href: "/dashboard?tab=build" },
      { label: "Build Planner", href: "/dashboard/planner" },
    ],
  },
  {
    title: "Bantuan",
    links: [
      { label: "Lacak Pesanan", href: "/lacak-pesanan" },
      { label: "Pesanan Saya", href: "/pesanan-saya" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Syarat & Ketentuan", href: "/syarat-ketentuan" },
      { label: "Kebijakan Privasi", href: "/kebijakan-privasi" },
    ],
  },
] as const;

const NON_AFFILIATION_DISCLAIMER =
  "Pernyataan Non-Afiliasi: Apiao Boost adalah penyedia jasa independen pihak ketiga dan tidak berafiliasi dengan, disponsori, atau disetujui secara resmi oleh Kuro Games. Seluruh nama game dan merek dagang terkait merupakan milik pemilik masing-masing. Seluruh elemen visual pada situs ini dibuat secara orisinal.";

interface MagneticButtonProps {
  href: string;
  className?: string;
  children: ReactNode;
  strength?: number;
}

function MagneticPillLink({
  href,
  className,
  children,
  strength = 0.22,
}: MagneticButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.4 });

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== "mouse") return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);
    x.set(Math.max(-10, Math.min(10, offsetX * strength)));
    y.set(Math.max(-8, Math.min(8, offsetY * strength)));
  };

  const handlePointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      className="inline-flex"
    >
      <Link href={href} className={className}>
        {children}
      </Link>
    </motion.div>
  );
}

export function MotionFooter({ className }: { className?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const [queueCount, setQueueCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/queue")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { activeQueueCount?: number } | null) => {
        if (!cancelled && typeof data?.activeQueueCount === "number") {
          setQueueCount(data.activeQueueCount);
        }
      })
      .catch(() => {
        // Non-blocking: biarkan queueCount tetap null jika jaringan terganggu
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const queueStatusLabel =
    queueCount === null
      ? "Antrean Kosong · Siap Proses"
      : queueCount === 0
        ? "Antrean Kosong · Siap Proses"
        : `${queueCount} Antrean Aktif`;

  const revealInitial = prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 };
  const revealAnimate = prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 };

  return (
    <footer
      className={cn(
        "relative z-20 w-full overflow-hidden border-t border-white/[0.08] bg-[#090B10] pt-12 sm:pt-16 pb-20 sm:pb-10 text-[#F4F2EC]",
        className,
      )}
    >
      {/* Subtle architectural grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse 85% 75% at 50% 0%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 85% 75% at 50% 0%, #000 35%, transparent 100%)",
        }}
      />

      {/* Soft radial aurora glow (Champagne Gold & Resonance Teal) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-[340px] w-[min(920px,95vw)] -translate-x-1/2 rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 30% 40%, rgba(209, 164, 80, 0.16), transparent 55%), radial-gradient(circle at 72% 45%, rgba(45, 212, 191, 0.12), transparent 55%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        {/* Top Hero-CTA Band */}
        <motion.div
          initial={revealInitial}
          whileInView={revealAnimate}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative rounded-2xl border border-white/[0.08] bg-[#11151E]/75 p-6 sm:p-8 md:p-10 backdrop-blur-md"
        >
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-5">
              {/* Live Queue Status Pill */}
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[#2DD4BF]/25 bg-[#090B10]/80 px-3.5 py-1.5 text-xs font-medium text-[#C3CBD9]">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2DD4BF]" />
                </span>
                <span className="tabular-nums">{queueStatusLabel}</span>
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[#F4F2EC] sm:text-3xl md:text-[2.125rem] md:leading-[1.18]">
                Fokus nikmati gamenya, biar kami bereskan sisanya.
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-[#9CA6BA]">
                Proses 100% manual tanpa skrip pihak ketiga, progres transparan real-time, dan estimasi pengerjaan yang jelas sejak awal.
              </p>
            </div>

            {/* Magnetic CTA Pills */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <MagneticPillLink
                href="/dashboard"
                className="group inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D1A450] px-6 py-3 text-sm font-semibold text-[#090B10] shadow-lg shadow-[#D1A450]/15 transition-colors hover:bg-[#F2D7A4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D1A450]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090B10]"
              >
                <span>Mulai Pilih Layanan</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </MagneticPillLink>

              <MagneticPillLink
                href="/lacak-pesanan"
                className="group inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.12] bg-[#181E2B]/80 px-5 py-3 text-sm font-medium text-[#F4F2EC] transition-colors hover:border-white/[0.22] hover:bg-[#181E2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090B10]"
              >
                <Search className="h-4 w-4 text-[#9CA6BA] transition-colors group-hover:text-[#2DD4BF]" />
                <span>Lacak Pesanan</span>
              </MagneticPillLink>
            </div>
          </div>
        </motion.div>

        {/* Middle Structured Links Grid */}
        <motion.div
          initial={revealInitial}
          whileInView={revealAnimate}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-8"
        >
          {/* Brand Column */}
          <div className="space-y-4 md:col-span-5">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/apiao-boost-logo.svg"
                alt="Apiao Boost"
                width={735}
                height={140}
                className="h-auto w-36 sm:w-40"
              />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#9CA6BA]">
              Layanan joki Wuthering Waves profesional untuk eksplorasi, quest, build karakter, hingga endgame — aman, manual, dan terukur.
            </p>
          </div>

          {/* Navigation Columns */}
          <nav
            aria-label="Navigasi footer"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7"
          >
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title} className="space-y-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8591A6]">
                  {column.title}
                </h3>
                <ul className="space-y-2.5">
                  {column.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group inline-flex items-center gap-1 text-sm text-[#C3CBD9] transition-colors hover:text-[#F4F2EC]"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#8591A6] opacity-0 -translate-x-0.5 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#D1A450]" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </motion.div>

        {/* Oversized Masked Brand Wordmark */}
        <div
          aria-hidden="true"
          className="mt-8 sm:mt-12 overflow-hidden border-t border-white/[0.06] pt-6 sm:pt-8 text-center"
        >
          <p
            className="select-none pointer-events-none whitespace-nowrap font-bold tracking-[-0.04em] text-[clamp(3rem,11vw,8.5rem)] leading-none text-white/[0.04]"
            style={{
              maskImage: "linear-gradient(to bottom, #000 45%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, #000 45%, transparent 100%)",
            }}
          >
            APIAO BOOST
          </p>
        </div>

        {/* Bottom Copyright & Verbatim Kuro Games Non-Affiliation Disclaimer */}
        <div className="mt-6 space-y-4 border-t border-white/[0.06] pt-6">
          <div className="flex flex-col items-start justify-between gap-2 text-xs text-[#9CA6BA] sm:flex-row sm:items-center">
            <p>&copy; {new Date().getFullYear()} Apiao Boost. Seluruh hak cipta dilindungi.</p>
            <p className="text-[#8591A6]">Jasa Joki Wuthering Waves Independen</p>
          </div>

          <p className="text-[11px] leading-relaxed text-[#8591A6]">
            {NON_AFFILIATION_DISCLAIMER}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default MotionFooter;
