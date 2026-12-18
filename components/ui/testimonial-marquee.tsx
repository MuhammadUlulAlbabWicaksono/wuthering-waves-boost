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
}

export interface TestimonialMarqueeProps {
  testimonials?: PublicTestimonialDTO[];
  className?: string;
}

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

          <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
            <BadgeCheck className="h-3 w-3 shrink-0" />
            Terverifikasi
          </span>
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
          className="h-8 w-8 shrink-0 rounded-full border border-[#D1A450]/35 bg-[#D1A450]/12 text-[#D1A450] flex items-center justify-center text-[11px] font-bold tracking-wide"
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
  if (realReviews.length === 0) return null;

  const row1Slots = buildRowSlots(realReviews, 0);
  const row2Slots = buildRowSlots(
    realReviews,
    Math.ceil(realReviews.length / 2),
  );

  return (
    <div className={cn("w-full max-w-full overflow-hidden space-y-4", className)}>
      {/* Compact header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D1A450]">
          Ulasan &amp; Pengalaman Pemain
        </p>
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
