"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Compass,
  Hammer,
  Plus,
  ShoppingCart,
  Swords,
  Tag,
} from "lucide-react";
import {
  AstriteGlyph,
  ElementEmblem,
  ResonatorMonogram,
} from "@/components/brand/OriginalVisuals";
import { formatRupiah } from "@/lib/format";
import type { PublicPromoDTO } from "@/components/LandingClient";

interface CarouselCardSpec {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  badge?: string;
  ctaLabel: string;
  href: string;
  accent: "gold" | "teal";
  renderPreview: () => React.ReactNode;
}

type MarqueeToken =
  | { kind: "pill"; label: string; accent?: "gold" | "teal" }
  | { kind: "spacer"; widthClass: string };

const MARQUEE_LANE_1: MarqueeToken[] = [
  { kind: "pill", label: "Huanglong 100%", accent: "gold" },
  { kind: "spacer", widthClass: "w-20" },
  { kind: "pill", label: "Rinascita Full Map" },
  { kind: "spacer", widthClass: "w-14" },
  { kind: "pill", label: "Tower of Adversity", accent: "teal" },
  { kind: "spacer", widthClass: "w-24" },
  { kind: "pill", label: "Ascension Rank 1–6" },
  { kind: "spacer", widthClass: "w-16" },
  { kind: "pill", label: "Diskon 10% Sub-Region", accent: "gold" },
  { kind: "spacer", widthClass: "w-20" },
];

const MARQUEE_LANE_2: MarqueeToken[] = [
  { kind: "spacer", widthClass: "w-16" },
  { kind: "pill", label: "Daily 240 Waveplate", accent: "teal" },
  { kind: "spacer", widthClass: "w-24" },
  { kind: "pill", label: "Tactical Hologram" },
  { kind: "spacer", widthClass: "w-14" },
  { kind: "pill", label: "Farming & Tuning Echo", accent: "gold" },
  { kind: "spacer", widthClass: "w-20" },
  { kind: "pill", label: "Whimpering Wastes" },
  { kind: "spacer", widthClass: "w-16" },
  { kind: "pill", label: "Koordinasi OTP via WA", accent: "teal" },
];

function MarqueeStrip({
  tokens,
  direction,
}: {
  tokens: MarqueeToken[];
  direction: "left" | "right";
}) {
  const renderGroup = (suffix: string) => (
    <div className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={suffix === "b"}>
      {tokens.map((token, idx) =>
        token.kind === "spacer" ? (
          <span
            key={`${suffix}-s-${idx}`}
            aria-hidden="true"
            className={`${token.widthClass} h-9 rounded-full border border-white/[0.05] bg-white/[0.015] shrink-0`}
          />
        ) : (
          <span
            key={`${suffix}-p-${idx}`}
            className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-xs font-medium whitespace-nowrap shrink-0 ${
              token.accent === "gold"
                ? "border-[#E5B95C]/30 bg-[#E5B95C]/[0.08] text-[#F4F2EC]"
                : token.accent === "teal"
                  ? "border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.08] text-[#F4F2EC]"
                  : "border-white/[0.09] bg-[#11151E] text-[#9CA6BA]"
            }`}
          >
            <Plus
              className={`h-3 w-3 shrink-0 ${
                token.accent === "gold"
                  ? "text-[#E5B95C]"
                  : token.accent === "teal"
                    ? "text-[#2DD4BF]"
                    : "text-[#667085]"
              }`}
            />
            {token.label}
          </span>
        ),
      )}
    </div>
  );

  return (
    <div className="marquee-viewport marquee-mask w-full overflow-hidden">
      <div className={direction === "left" ? "marquee-track-left" : "marquee-track-right"}>
        {renderGroup("a")}
        {renderGroup("b")}
      </div>
    </div>
  );
}

export default function ServiceCarouselShowcase({
  maintDailyPrice,
  matrixPrice,
  activePromo,
}: {
  maintDailyPrice: number;
  matrixPrice: number;
  activePromo?: PublicPromoDTO | null;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const dragStartX = useRef<number | null>(null);
  const dragDeltaX = useRef(0);
  const didDrag = useRef(false);

  const cards: CarouselCardSpec[] = [
    {
      id: "eksplorasi",
      indexLabel: "01",
      title: "Eksplorasi Map & Quest",
      subtitle:
        "Bersihkan 100% map Huanglong & Rinascita, Main Quest, Companion, hingga Side Quest untuk panen Astrite penuh.",
      priceLabel: "Mulai Rp 6.000",
      badge: "Diskon 10% Sub-Region",
      ctaLabel: "Hitung Area",
      href: "/dashboard?tab=eksplorasi",
      accent: "gold",
      renderPreview: () => (
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#090B10] p-4 flex flex-col justify-between">
          {/* Abstract topographic contour rings (100% original SVG) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 280 150"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            fill="none"
          >
            <circle cx="215" cy="40" r="95" stroke="#E5B95C" strokeWidth="0.7" strokeDasharray="3 5" />
            <circle cx="215" cy="40" r="62" stroke="#2DD4BF" strokeWidth="0.7" />
            <circle cx="215" cy="40" r="30" stroke="#E5B95C" strokeWidth="0.9" />
            <path d="M0 120 Q80 85 160 112 T280 90" stroke="#E5B95C" strokeOpacity="0.45" strokeWidth="1" />
            <path d="M0 138 Q95 104 175 128 T280 112" stroke="#2DD4BF" strokeOpacity="0.35" strokeWidth="0.8" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5B95C]/30 bg-[#11151E]/90 px-2.5 py-1 text-[11px] font-semibold text-[#E5B95C]">
              <Compass className="h-3.5 w-3.5" />
              Huanglong · Rinascita
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[11px] font-mono font-bold text-[#2DD4BF]">
              100%
            </span>
          </div>

          <div className="relative z-10 space-y-2.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#9CA6BA]">Eksplorasi Sub-Region</span>
                <span className="font-mono font-semibold text-[#F4F2EC]">100% Clear</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div className="h-full w-full rounded-full bg-[#E5B95C]" />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#11151E]/90 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#C3CBD9]">
                <AstriteGlyph className="h-4 w-4" />
                Estimasi Astrite
              </span>
              <span className="font-mono font-bold text-[#E5B95C]">Full Collect</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "build",
      indexLabel: "02",
      title: "Build Resonator & Echo",
      subtitle:
        "Naikkan Ascension Resonator & Weapon Rank 1–6, upgrade Forte Lv. 10, sampai farming dan tuning Echo siap tempur.",
      priceLabel: "Hitung per tahap",
      ctaLabel: "Atur Build",
      href: "/dashboard?tab=build",
      accent: "gold",
      renderPreview: () => (
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#090B10] p-4 flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <ResonatorMonogram name="Jinhsi" element="Spectro" rarity={5} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#F4F2EC] truncate">Resonator Build</span>
                <ElementEmblem element="Spectro" className="h-3.5 w-3.5 shrink-0" />
              </div>
              <p className="text-[11px] text-[#9CA6BA] mt-0.5">Ascension · Forte · Echo</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.07] bg-[#11151E] px-2.5 py-2">
                <span className="block text-[10px] text-[#9CA6BA]">Ascension</span>
                <span className="font-mono text-xs font-bold text-[#E5B95C]">Rank 1 → 6</span>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-[#11151E] px-2.5 py-2">
                <span className="block text-[10px] text-[#9CA6BA]">Forte Skill</span>
                <span className="font-mono text-xs font-bold text-[#F4F2EC]">Max Lv. 10</span>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[#E5B95C]/25 bg-[#E5B95C]/[0.07] px-3 py-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#F4F2EC] font-medium">
                <Hammer className="h-3.5 w-3.5 text-[#E5B95C]" />
                Farming &amp; Tuning Echo
              </span>
              <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "maintenance",
      indexLabel: "03",
      title: "Maintenance Akun",
      subtitle:
        "Daily Activity 100/100, klaim 60 Astrite, dan habiskan 240 Waveplate rutin saat jadwal Anda sedang padat.",
      priceLabel: `Mulai ${formatRupiah(maintDailyPrice)}/hari`,
      ctaLabel: "Pilih Durasi",
      href: "/dashboard?tab=maintenance",
      accent: "teal",
      renderPreview: () => (
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#090B10] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F2EC]">
              <Calendar className="h-3.5 w-3.5 text-[#2DD4BF]" />
              Checklist Harian
            </span>
            <span className="rounded-md bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 px-2 py-0.5 text-[10px] font-mono font-bold text-[#2DD4BF]">
              1–30 Hari
            </span>
          </div>

          <div className="space-y-2">
            {[
              { label: "Daily Activity 100/100", meta: "60 Astrite" },
              { label: "240 Waveplate Clear", meta: "Sesuai Request" },
              { label: "Weekly Boss & Podcast", meta: "Add-on Opsional" },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#11151E] px-3 py-1.5 text-[11px]"
              >
                <span className="inline-flex items-center gap-2 text-[#F4F2EC]">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2DD4BF]/20 text-[#2DD4BF]">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  {row.label}
                </span>
                <span className="font-mono text-[10px] text-[#9CA6BA]">{row.meta}</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "endgame",
      indexLabel: "04",
      title: "End-Game Team Planner",
      subtitle:
        "Susun sendiri tim sesuai roster akun untuk Tower of Adversity, Whimpering Wastes, Matrix, atau boss Tactical Hologram.",
      priceLabel: `Mulai ${formatRupiah(matrixPrice)}`,
      badge: "Sistem Vigor Live",
      ctaLabel: "Buka Team Planner",
      href: "/dashboard/planner",
      accent: "teal",
      renderPreview: () => (
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#090B10] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F2EC]">
              <Swords className="h-3.5 w-3.5 text-[#2DD4BF]" />
              Komposisi Tim
            </span>
            <span className="rounded-md border border-white/[0.1] bg-[#11151E] px-2 py-0.5 text-[10px] font-mono text-[#E5B95C]">
              Vigor 10/10
            </span>
          </div>

          <div className="flex items-center justify-center gap-3 py-1">
            <ResonatorMonogram name="Cartethyia" element="Aero" rarity={5} size="md" />
            <ResonatorMonogram name="Changli" element="Fusion" rarity={5} size="md" />
            <ResonatorMonogram name="Shorekeeper" element="Spectro" rarity={5} size="md" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {["ToA", "Whiwa", "Matrix", "Hologram"].map((m) => (
              <span
                key={m}
                className="flex-1 text-center rounded-md border border-white/[0.08] bg-[#11151E] py-1 text-[10px] font-semibold text-[#C3CBD9]"
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "combo",
      indexLabel: "05",
      title: activePromo ? `Promo ${activePromo.code}` : "Paket Combo Keranjang",
      subtitle: activePromo
        ? activePromo.description ||
          "Gabungkan beberapa layanan di Keranjang dan tempel kode promo aktif ini saat checkout untuk potongan langsung."
        : "Gabungkan Eksplorasi, Build, Maintenance, dan End-Game dalam satu keranjang sekali bayar lewat Midtrans.",
      priceLabel: activePromo
        ? activePromo.discountType === "PERCENT"
          ? `Diskon ${activePromo.discountValue}%`
          : `Hemat ${formatRupiah(activePromo.discountValue)}`
        : "1× Checkout Multi-Layanan",
      badge: activePromo ? "Kode Promo Aktif" : "Multi-Service Cart",
      ctaLabel: activePromo ? "Pakai Promo" : "Susun Keranjang",
      href: "/dashboard",
      accent: "gold",
      renderPreview: () => (
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#E5B95C]/25 bg-[#090B10] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5B95C]">
              <ShoppingCart className="h-3.5 w-3.5" />
              Ringkasan Combo
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#E5B95C]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#E5B95C]">
              <Tag className="h-3 w-3" />
              {activePromo ? activePromo.code : "-10% Sub-Region"}
            </span>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#11151E] px-3 py-1.5">
              <span className="text-[#C3CBD9]">Eksplorasi + Maintenance</span>
              <span className="font-mono text-[#E5B95C]">1 Invoice</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#11151E] px-3 py-1.5">
              <span className="text-[#C3CBD9]">QRIS · E-Wallet · VA</span>
              <span className="font-mono text-[#2DD4BF]">Midtrans</span>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const total = cards.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Smooth auto-step every 4.2s; pauses immediately on hover/focus/drag or reduced-motion
  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion, total]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    dragStartX.current = e.clientX;
    dragDeltaX.current = 0;
    didDrag.current = false;
    setIsPaused(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    dragDeltaX.current = e.clientX - dragStartX.current;
    if (Math.abs(dragDeltaX.current) > 10) {
      didDrag.current = true;
    }
  };

  const handlePointerUp = () => {
    if (dragStartX.current === null) return;
    const delta = dragDeltaX.current;
    dragStartX.current = null;
    dragDeltaX.current = 0;
    if (delta <= -45) {
      goNext();
    } else if (delta >= 45) {
      goPrev();
    }
    setIsPaused(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    }
  };

  return (
    <section
      id="layanan"
      className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10]/94 py-20 sm:py-24 overflow-x-clip"
    >
      {/* Header */}
      <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
        <div className="space-y-2 max-w-xl">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
            Pilih target akun yang mau Anda bereskan.
          </h2>
          <p className="text-sm text-[#9CA6BA]">
            Geser atau klik kartu layanan untuk melihat detail, lalu langsung hitung harga pasti di katalog.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-end">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Layanan sebelumnya"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-[#11151E] text-[#F4F2EC] hover:border-[#E5B95C]/60 hover:text-[#E5B95C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Layanan berikutnya"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-[#11151E] text-[#F4F2EC] hover:border-[#E5B95C]/60 hover:text-[#E5B95C] transition-colors cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Infinite Horizontal Circular Carousel Stage */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Showcase Layanan Apiao Boost"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full overflow-hidden select-none touch-pan-y focus:outline-none"
      >
        {/* Left & Right Glass / Obsidian Edge Vignette Masks (ZEN-inspired depth) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-30 w-10 sm:w-24 lg:w-36 bg-gradient-to-r from-[#090B10] via-[#090B10]/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-30 w-10 sm:w-24 lg:w-36 bg-gradient-to-l from-[#090B10] via-[#090B10]/80 to-transparent"
        />

        {/* Centered 3D/2.5D Card Track */}
        <div className="relative mx-auto h-[460px] sm:h-[480px] w-full max-w-[1440px] flex items-center justify-center">
          {cards.map((card, index) => {
            let offset = (index - activeIndex + total) % total;
            if (offset > Math.floor(total / 2)) offset -= total;

            const isCenter = offset === 0;
            const isAdjacent = Math.abs(offset) === 1;

            // ZEN-inspired center card elevation + smooth flanking depth
            const translateXPercent = offset * 105;
            const translateYPx = isCenter ? -10 : isAdjacent ? 12 : 24;
            const scale = isCenter ? 1 : isAdjacent ? 0.91 : 0.82;
            const opacity = isCenter ? 1 : isAdjacent ? 0.68 : 0.28;
            const zIndex = isCenter ? 25 : isAdjacent ? 15 : 5;

            const borderStyle = isCenter
              ? card.accent === "teal"
                ? "border-[#2DD4BF]/50 shadow-[0_24px_60px_-20px_rgba(45,212,191,0.22)]"
                : "border-[#E5B95C]/50 shadow-[0_24px_60px_-20px_rgba(229,185,92,0.22)]"
              : "border-white/[0.08]";

            return (
              <div
                key={card.id}
                aria-hidden={!isCenter}
                onClick={() => {
                  if (!isCenter && !didDrag.current) {
                    setActiveIndex(index);
                  }
                }}
                style={{
                  transform: `translate3d(${translateXPercent}%, ${translateYPx}px, 0) scale(${scale})`,
                  opacity,
                  zIndex,
                }}
                className={`absolute top-1/2 -mt-[210px] sm:-mt-[216px] w-[min(86vw,385px)] h-[420px] sm:h-[432px] rounded-2xl border bg-[#11151E] p-5 sm:p-6 flex flex-col justify-between transition-[transform,opacity,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${borderStyle} ${
                  isCenter ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
                }`}
              >
                {/* Top Meta Bar */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-mono text-xs font-bold text-[#667085] tabular-nums">
                    {card.indexLabel} / 0{total}
                  </span>
                  {card.badge ? (
                    <span
                      className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold ${
                        card.accent === "teal"
                          ? "border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]"
                          : "border-[#E5B95C]/30 bg-[#E5B95C]/10 text-[#E5B95C]"
                      }`}
                    >
                      {card.badge}
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono font-semibold text-[#E5B95C] tabular-nums">
                      {card.priceLabel}
                    </span>
                  )}
                </div>

                {/* Bespoke Mini-UI Product Preview Stage */}
                <div className="h-[178px] w-full shrink-0">{card.renderPreview()}</div>

                {/* Copy & Action */}
                <div className="mt-4 flex flex-1 flex-col justify-between">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#F4F2EC]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#9CA6BA] leading-relaxed line-clamp-2">
                      {card.subtitle}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3">
                    <span className="font-mono text-xs sm:text-sm font-bold text-[#E5B95C] tabular-nums">
                      {card.priceLabel}
                    </span>
                    <Link
                      href={card.href}
                      tabIndex={isCenter ? 0 : -1}
                      onClick={(e) => {
                        if (!isCenter) {
                          e.preventDefault();
                          setActiveIndex(index);
                        }
                      }}
                      className={`inline-flex min-h-[38px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                        isCenter
                          ? card.accent === "teal"
                            ? "bg-[#2DD4BF] text-[#090B10] hover:bg-[#5EEAD4]"
                            : "bg-[#E5B95C] text-[#090B10] hover:bg-[#EFC974]"
                          : "border border-white/[0.12] bg-[#181E2B] text-[#F4F2EC]"
                      }`}
                    >
                      <span>{card.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dot Indicators & All Catalog Link */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {cards.map((card, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={card.id}
                type="button"
                aria-label={`Tampilkan ${card.title}`}
                aria-current={active ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? "w-7 bg-[#E5B95C]"
                    : "w-2 bg-white/20 hover:bg-white/40"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* ZEN-Inspired 2-Lane Infinite Capability Marquee */}
      <div className="mt-14 space-y-3">
        <MarqueeStrip tokens={MARQUEE_LANE_1} direction="left" />
        <MarqueeStrip tokens={MARQUEE_LANE_2} direction="right" />
      </div>
    </section>
  );
}
