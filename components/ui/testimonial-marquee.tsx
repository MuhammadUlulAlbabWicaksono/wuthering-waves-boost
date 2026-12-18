"use client";

import { BadgeCheck, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicTestimonialDTO } from "@/components/LandingClient";

export interface MarqueeReviewItem {
  id: string;
  customerMask: string;
  serviceSummary: string;
  rating: number;
  reviewText: string;
  isSample?: boolean;
}

export interface TestimonialMarqueeProps {
  testimonials?: PublicTestimonialDTO[];
  className?: string;
}

// ============================================================================
// TODO: HAPUS SAMPLE_REVIEWS SEBELUM HOSTING / PRODUCTION
// Data contoh di bawah ini hanya ditampilkan saat ulasan order nyata di DB
// masih kurang dari 3 entri, dan otomatis digantikan ketika >= 3 ulasan nyata
// tersedia.
// ============================================================================
const SAMPLE_REVIEWS: MarqueeReviewItem[] = [
  {
    id: "sample-rinascita",
    customerMask: "R***a",
    serviceSummary: "Eksplorasi Rinascita 100%",
    rating: 5,
    reviewText:
      "Semua chest, Sonance Casket, dan puzzle Rinascita beres 100% dalam sehari. Laporan screenshot per area rapi, Astrite langsung ngumpul buat banner berikutnya.",
    isSample: true,
  },
  {
    id: "sample-toa",
    customerMask: "D***n",
    serviceSummary: "Clear Tower of Adversity",
    rating: 5,
    reviewText:
      "Full 30/30 Crest di Hazard Zone padahal build Resonator saya belum maksimal. Booster komunikatif via WA, koordinasi OTP aman tanpa bentrok jam main.",
    isSample: true,
  },
  {
    id: "sample-build",
    customerMask: "K***i",
    serviceSummary: "Build Resonator & Echo",
    rating: 5,
    reviewText:
      "Tuning Echo dan substat Crit Rate/DMG Resonator utama naik drastis. Material Forte serta Ascension juga dirapikan tanpa boros Waveplate.",
    isSample: true,
  },
  {
    id: "sample-daily",
    customerMask: "A***f",
    serviceSummary: "Maintenance Daily 7 Hari",
    rating: 5,
    reviewText:
      "Pas lagi sibuk kerja seminggu penuh, semua Daily Activity, Waveplate, dan event harian aman terkendali. Tiap malam selalu dikirimi rekap progres.",
    isSample: true,
  },
  {
    id: "sample-hologram",
    customerMask: "F***z",
    serviceSummary: "Tactical Hologram",
    rating: 5,
    reviewText:
      "Difficulty VI Crownless sama Tempest Mephis yang bikin pusing akhirnya tembus murni manual. Proses cepat, aman, dan tanpa skrip aneh-aneh.",
    isSample: true,
  },
  {
    id: "sample-huanglong",
    customerMask: "N***a",
    serviceSummary: "Eksplorasi Huanglong",
    rating: 5,
    reviewText:
      "Sisa map Huanglong dari 60% dibabat habis sampai 100% di semua sub-region. Harga transparan sesuai kalkulator, tidak ada biaya tambahan di belakang.",
    isSample: true,
  },
];

function mapDbTestimonials(
  testimonials: PublicTestimonialDTO[],
): MarqueeReviewItem[] {
  return testimonials.map((item) => {
    const normalizedRating =
      typeof item.rating === "number" && item.rating >= 1 && item.rating <= 5
        ? Math.round(item.rating)
        : 5;

    return {
      id: `real-${item.idShort}`,
      customerMask: item.customerMask?.trim() || "Rover",
      serviceSummary: item.serviceSummary?.trim() || "Layanan Apiao Boost",
      rating: normalizedRating,
      reviewText:
        item.reviewText?.trim() ||
        "Pengerjaan rapi, koordinasi OTP lancar via WhatsApp, dan bukti screenshot selesai lengkap.",
      isSample: false,
    };
  });
}

function getInitials(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, "").trim();
  if (!cleaned) return "AB";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

interface RowSlot {
  slotKey: string;
  item: MarqueeReviewItem;
}

function buildRowSlots(
  items: MarqueeReviewItem[],
  offset: number,
  minCount = 6,
): RowSlot[] {
  if (items.length === 0) return [];

  const rotated = items.map(
    (_, idx) => items[(idx + offset) % items.length],
  );
  const targetLength = Math.max(rotated.length, minCount);
  const slots: RowSlot[] = [];

  for (let i = 0; i < targetLength; i += 1) {
    const item = rotated[i % rotated.length];
    slots.push({
      slotKey: `${item.id}-slot-${i}`,
      item,
    });
  }

  return slots;
}

function TestimonialCard({ item }: { item: MarqueeReviewItem }) {
  const initials = getInitials(item.customerMask);

  return (
    <article
      className={cn(
        "w-[300px] sm:w-[340px] shrink-0 rounded-2xl border border-white/[0.08] bg-[#11151E]/95 p-5",
        "flex flex-col justify-between gap-3.5 transition-colors duration-200",
        "hover:border-white/[0.16] hover:bg-[#181E2B]/90",
      )}
    >
      <div className="space-y-3">
        {/* Top row: 5 gold stars + verification/sample badge */}
        <div className="flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-0.5"
            aria-label={`Rating ${item.rating} dari 5 bintang`}
          >
            {Array.from({ length: 5 }).map((_, starIdx) => (
              <Star
                key={starIdx}
                className={cn(
                  "h-3.5 w-3.5",
                  starIdx < item.rating
                    ? "fill-[#D1A450] text-[#D1A450]"
                    : "text-white/15",
                )}
              />
            ))}
          </div>

          {item.isSample ? (
            <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-[#9CA6BA]">
              Contoh Ulasan
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
              <BadgeCheck className="h-3 w-3 shrink-0" />
              Terverifikasi
            </span>
          )}
        </div>

        {/* Quote text */}
        <p className="text-xs sm:text-[13px] leading-relaxed text-[#C3CBD9] line-clamp-3">
          &ldquo;{item.reviewText}&rdquo;
        </p>
      </div>

      {/* Bottom row: original initials avatar pill + customerMask + serviceSummary */}
      <div className="flex items-center gap-3 pt-2.5 border-t border-white/[0.06] min-w-0">
        <div
          aria-hidden="true"
          className={cn(
            "h-8 w-8 shrink-0 rounded-full border flex items-center justify-center text-[11px] font-bold tracking-wide",
            item.isSample
              ? "border-white/[0.10] bg-[#181E2B] text-[#C3CBD9]"
              : "border-[#D1A450]/35 bg-[#D1A450]/12 text-[#D1A450]",
          )}
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#F4F2EC] truncate">
            {item.customerMask}
          </p>
          <p className="text-[11px] text-[#9CA6BA] truncate">
            {item.serviceSummary}
          </p>
        </div>
      </div>
    </article>
  );
}

export function TestimonialMarquee({
  testimonials = [],
  className,
}: TestimonialMarqueeProps) {
  const realReviews = mapDbTestimonials(testimonials);
  const hasSamples = realReviews.length < 3;
  const activeReviews = hasSamples
    ? [...realReviews, ...SAMPLE_REVIEWS]
    : realReviews;

  const row1Slots = buildRowSlots(activeReviews, 0);
  const row2Slots = buildRowSlots(
    activeReviews,
    Math.ceil(activeReviews.length / 2),
  );

  return (
    <div className={cn("w-full max-w-full overflow-hidden space-y-4", className)}>
      {/* Compact header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D1A450]">
          Ulasan &amp; Pengalaman Pemain
        </p>
        {hasSamples && (
          <p className="text-[11px] text-[#667085] leading-snug">
            Termasuk contoh ulasan (akan diganti otomatis oleh ulasan order nyata)
          </p>
        )}
      </div>

      {/* Dual-row opposite-direction infinite marquee */}
      <div
        className="marquee-viewport marquee-mask relative w-full overflow-hidden space-y-4 py-1"
        aria-label="Ulasan pelanggan Apiao Boost"
      >
        {/* Row 1: moves left */}
        <div className="marquee-track-left">
          {[0, 1].map((dupIndex) => (
            <div
              key={`row1-dup-${dupIndex}`}
              aria-hidden={dupIndex === 1 ? true : undefined}
              className="flex shrink-0 items-stretch gap-4 pr-4"
            >
              {row1Slots.map((slot) => (
                <TestimonialCard
                  key={`r1-${dupIndex}-${slot.slotKey}`}
                  item={slot.item}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Row 2: moves right */}
        <div className="marquee-track-right">
          {[0, 1].map((dupIndex) => (
            <div
              key={`row2-dup-${dupIndex}`}
              aria-hidden={dupIndex === 1 ? true : undefined}
              className="flex shrink-0 items-stretch gap-4 pr-4"
            >
              {row2Slots.map((slot) => (
                <TestimonialCard
                  key={`r2-${dupIndex}-${slot.slotKey}`}
                  item={slot.item}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default TestimonialMarquee;
