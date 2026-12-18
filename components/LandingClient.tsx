"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { SceneMount } from "@/components/three/SceneMount";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { SectionReveal } from "@/components/motion/SectionReveal";
import { ApiaoIntroReveal } from "@/components/motion/ApiaoIntroReveal";
import ServiceCarouselShowcase from "@/components/landing/ServiceCarouselShowcase";
import AboutSection from "@/components/landing/AboutSection";
import WorkflowBentoSection from "@/components/landing/WorkflowBentoSection";
import ComparisonCard from "@/components/ui/card-21";
import FAQs from "@/components/ui/text-reveal-faqs";
import {
  ENDGAME_MODE_PRICES,
  getEffectivePrice,
  type PriceOverrideMap,
} from "@/lib/pricing";
import { formatRupiah } from "@/lib/format";

export interface PublicTestimonialDTO {
  idShort: string;
  customerMask: string;
  serviceSummary: string;
  rating: number | null;
  reviewText: string | null;
  proofImageUrl: string | null;
  completedAtIso: string | null;
}

export interface PublicStatsDTO {
  totalCompletedOrders: number;
  avgRating: number | null;
  ratingCount: number;
}

export interface PublicPromoDTO {
  code: string;
  description: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  remainingUses: number | null;
  validUntilIso: string | null;
}

function subscribeDesktop(cb: () => void) {
  const mq = window.matchMedia("(min-width: 768px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getDesktopSnapshot() {
  return window.matchMedia("(min-width: 768px)").matches;
}

function getDesktopServerSnapshot() {
  return false;
}

export default function LandingClient({
  stats,
  testimonials,
  priceOverrides,
  activePromo,
}: {
  stats: PublicStatsDTO;
  testimonials: PublicTestimonialDTO[];
  priceOverrides?: PriceOverrideMap;
  activePromo?: PublicPromoDTO | null;
}) {
  const prefersReducedMotion = useReducedMotion();
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot,
  );
  const aboutRef = useRef<HTMLElement>(null);
  const { scrollYProgress: curtainProgress } = useScroll({
    target: aboutRef,
    offset: ["start end", "start start"],
  });
  const heroScale = useTransform(curtainProgress, [0, 1], [1, 0.96]);
  const heroOpacity = useTransform(curtainProgress, [0, 1], [1, 0.35]);
  const heroY = useTransform(curtainProgress, [0, 1], [0, -28]);
  const enableCurtain = isDesktop && !prefersReducedMotion;

  const [copiedCode, setCopiedCode] = useState(false);

  const maintDailyPrice = getEffectivePrice("maintenance.daily", 15000, priceOverrides);
  const matrixPrice = getEffectivePrice(
    "endgame.Matrix",
    ENDGAME_MODE_PRICES.Matrix,
    priceOverrides,
  );

  const handleCopyPromo = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      toast.success(`Kode promo ${code} tersalin! Tempel saat checkout.`);
      setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      toast(`Gunakan kode promo: ${code} saat checkout.`);
    }
  };

  const promoHeadline = activePromo
    ? activePromo.discountType === "PERCENT"
      ? `Hemat ${activePromo.discountValue}% di Checkout`
      : `Potongan ${formatRupiah(activePromo.discountValue)}`
    : "Diskon 10% Full Sub-Region";

  return (
    <SmoothScroll>
      <>
        <ApiaoIntroReveal />
        <div
          aria-hidden="true"
          className="obsidian-atmosphere pointer-events-none fixed inset-0 z-0"
        />
        <SceneMount />

        <div className="relative z-10 min-h-screen w-full overflow-x-clip flex flex-col">
          {/* ─── HERO → ABOUT US STICKY DEPTH CURTAIN + AXIS SPLIT & RACK FOCUS ─── */}
          <div className="relative">
            {/* ─── SECTION 1: HERO EDITORIAL + KARTU PROMO DINAMIS ─── */}
            <section
              id="hero"
              className="relative md:sticky md:top-0 z-10 w-full min-h-[100svh] flex items-center pt-24 pb-20"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(62%_56%_at_26%_50%,rgba(9, 11, 16,0.8)_0%,rgba(9, 11, 16,0.38)_55%,transparent_100%)]"
              />
              <motion.div
                style={
                  enableCurtain
                    ? { scale: heroScale, opacity: heroOpacity, y: heroY }
                    : undefined
                }
                className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 will-change-transform"
              >
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
              >
                {/* Kiri: Promise, 1 CTA Utama & 3 Fakta Singkat */}
                <div className="lg:col-span-7 flex flex-col items-start text-left">
                  <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-[-0.03em] leading-[1.09] text-[#F4F2EC] text-balance">
                    Bereskan map, build Resonator, dan clear End-Game tanpa habis waktu grinding.
                  </h1>
                  <p className="mt-5 text-base sm:text-lg text-[#C3CBD9] leading-relaxed max-w-xl">
                    100% dikerjakan manual oleh booster Apiao Boost. Tanpa simpan password di web, koordinasi OTP langsung lewat WhatsApp.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <Link
                      href="/dashboard"
                      className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[#D1A450] hover:bg-[#F2D7A4] active:scale-[0.98] px-6 py-3.5 text-sm sm:text-base font-bold text-[#090B10] transition-all"
                    >
                      <span>Pilih Layanan &amp; Cek Harga</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/lacak-pesanan"
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/[0.14] bg-[#11151E]/85 hover:border-white/[0.28] hover:bg-[#181E2B] px-5 py-3.5 text-sm sm:text-base font-semibold text-[#F4F2EC] transition-colors"
                    >
                      Lacak Pesanan
                    </Link>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9CA6BA]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" />
                      100% Manual
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-4 w-4 text-[#D1A450]" />
                      Koordinasi OTP via WA
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2DD4BF]" />
                      Bayar Resmi Midtrans
                    </span>
                  </div>
                </div>

                {/* Kanan: 1 Kartu Promo Dinamis (/admin/promos atau fallback Diskon 10% Full Sub-Region) */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-[#D1A450]/30 bg-[#11151E]/92 backdrop-blur-md p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/45">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D1A450]/30 bg-[#D1A450]/10 px-2.5 py-1 text-[11px] font-semibold text-[#D1A450]">
                        <Tag className="h-3.5 w-3.5" />
                        {activePromo ? "Promo Aktif" : "Penawaran Otomatis"}
                      </span>
                      {activePromo?.remainingUses !== null &&
                        activePromo?.remainingUses !== undefined && (
                          <span className="text-[11px] font-medium text-[#2DD4BF] tabular-nums">
                            Sisa kuota: {activePromo.remainingUses}
                          </span>
                        )}
                    </div>

                    <div className="space-y-2">
                      <p className="text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#F4F2EC] leading-tight">
                        {promoHeadline}
                      </p>
                      <p className="text-sm text-[#9CA6BA] leading-relaxed">
                        {activePromo
                          ? activePromo.description ||
                            "Masukkan kode ini di kolom promo saat checkout untuk langsung memotong total pesanan Anda."
                          : "Pilih seluruh area dalam satu sub-region Huanglong atau Rinascita di katalog Eksplorasi & Quest untuk potongan otomatis 10% tanpa kupon."}
                      </p>
                    </div>

                    {activePromo ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#090B10]/90 px-4 py-3">
                          <span className="font-mono text-base font-bold tracking-wider text-[#D1A450]">
                            {activePromo.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyPromo(activePromo.code)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#181E2B] hover:border-[#D1A450]/50 px-3 py-1.5 text-xs font-semibold text-[#F4F2EC] transition-colors cursor-pointer"
                          >
                            {copiedCode ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-[#D1A450]" />
                                Salin Kode
                              </>
                            )}
                          </button>
                        </div>

                        {(activePromo.minOrderAmount > 0 ||
                          activePromo.maxDiscount ||
                          activePromo.validUntilIso) && (
                          <p className="text-[11px] text-[#9CA6BA] flex flex-wrap gap-x-3 gap-y-1">
                            {activePromo.minOrderAmount > 0 && (
                              <span>Min. order {formatRupiah(activePromo.minOrderAmount)}</span>
                            )}
                            {activePromo.maxDiscount && (
                              <span>Maks. diskon {formatRupiah(activePromo.maxDiscount)}</span>
                            )}
                            {activePromo.validUntilIso && (
                              <span>
                                Berlaku s/d{" "}
                                {new Date(activePromo.validUntilIso).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#090B10]/80 px-4 py-3 text-xs">
                        <span className="text-[#9CA6BA]">Paket satuan mulai dari</span>
                        <span className="font-mono text-base font-bold text-[#D1A450] tabular-nums">
                          Rp 6.000
                        </span>
                      </div>
                    )}

                    <Link
                      href={activePromo ? "/dashboard" : "/dashboard?tab=eksplorasi"}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#181E2B] hover:border-[#D1A450]/50 hover:text-[#D1A450] py-3 px-4 text-xs sm:text-sm font-bold text-[#F4F2EC] transition-colors"
                    >
                      <span>
                        {activePromo ? "Pakai Promo di Katalog" : "Cek Harga Eksplorasi & Quest"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </motion.div>
              </motion.div>
            </section>

            {/* ─── SECTION 2: TENTANG APIAO BOOST (Axis Split + Gold Spine + Rack Focus) ─── */}
            <AboutSection sectionRef={aboutRef} />
          </div>

          {/* ─── SECTION 3: PERBANDINGAN APIAO BOOST VS JOKI MEDSOS MANUAL ─── */}
          <section
            id="perbandingan"
            className="relative z-20 w-full bg-[#090B10]/95 py-20 sm:py-24"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
            />
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
              <SectionReveal className="mx-auto max-w-2xl text-center space-y-3">
                <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
                  Kenapa pilih Apiao Boost dibanding joki medsos manual?
                </h2>
                <p className="text-sm sm:text-base text-[#9CA6BA] leading-relaxed">
                  Bandingkan langsung kenyamanan, keamanan akun, dan transparansi transaksi sebelum Anda order.
                </p>
              </SectionReveal>

              <SectionReveal delay={0.06}>
                <ComparisonCard />
              </SectionReveal>
            </div>
          </section>

          {/* ─── SECTION 3: INFINITE HORIZONTAL SERVICE CAROUSEL + TESTIMONIAL MARQUEE ─── */}
          <ServiceCarouselShowcase
            maintDailyPrice={maintDailyPrice}
            matrixPrice={matrixPrice}
            activePromo={activePromo}
            testimonials={testimonials}
          />

          {/* ─── SECTION 4: ALUR 3 LANGKAH + STANDAR KEAMANAN BENTO ─── */}
          <WorkflowBentoSection stats={stats} />

          {/* ─── SECTION 5: FAQ TEXT-REVEAL + CTA PENUTUP ─── */}
          <section
            id="faq"
            className="relative z-20 w-full bg-[#090B10]/96 py-20 sm:py-24"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
            />
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-14">
              <FAQs />

              <SectionReveal delay={0.08} className="rounded-2xl border border-[#D1A450]/25 bg-[#11151E] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-bold text-[#F4F2EC]">
                    Siap bereskan target akun Anda hari ini?
                  </h3>
                  <p className="text-sm text-[#9CA6BA]">
                    Cek estimasi biaya langsung di kalkulator Apiao Boost sebelum checkout.
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D1A450] hover:bg-[#F2D7A4] px-6 py-3 text-sm font-bold text-[#090B10] transition-colors shrink-0"
                >
                  <span>Pilih Layanan Sekarang</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </SectionReveal>
            </div>
          </section>
        </div>
      </>
    </SmoothScroll>
  );
}
