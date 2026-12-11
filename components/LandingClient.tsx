"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ImageIcon,
  Lock,
  ShieldCheck,
  Star,
  Tag,
} from "lucide-react";
import { SceneMount } from "@/components/three/SceneMount";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { CountUp } from "@/components/motion/CountUp";
import ServiceCarouselShowcase from "@/components/landing/ServiceCarouselShowcase";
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

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Pilih layanan & lihat total pasti",
    body: "Susun satu layanan atau gabungkan beberapa paket sekaligus di Keranjang tanpa biaya tersembunyi.",
  },
  {
    num: "02",
    title: "Login Google & bayar via Midtrans",
    body: "Invoice terkunci ke akun Google Anda. Mendukung QRIS, E-Wallet, Virtual Account, dan Transfer Bank.",
  },
  {
    num: "03",
    title: "Koordinasi OTP di WA & pantau progres",
    body: "Booster menghubungi WhatsApp Anda untuk sesi login lalu mengirim bukti screenshot saat target beres.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Apakah saya harus mengetik password akun game di website?",
    a: "Tidak pernah. Form checkout hanya meminta email akun game, server, dan nomor WhatsApp aktif. Koordinasi login/OTP dilakukan langsung via WhatsApp saat giliran pengerjaan.",
  },
  {
    q: "Apakah pengerjaan aman dari risiko banned?",
    a: "Setiap order dimainkan 100% manual oleh booster manusia tanpa cheat, skrip, atau makro. Anda juga bisa menitipkan catatan jadwal jam main agar sesi login tidak bentrok.",
  },
  {
    q: "Berapa lama estimasi selesai dan bagaimana cara pantau progres?",
    a: "Maintenance harian selesai di hari yang sama, sedangkan eksplorasi penuh atau End-Game rata-rata 1–2 hari kerja. Progres dan bukti screenshot bisa dicek kapan saja lewat Pesanan Saya atau Lacak Pesanan.",
  },
] as const;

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
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copiedCode, setCopiedCode] = useState(false);

  const maintDailyPrice = getEffectivePrice("maintenance.daily", 15000, priceOverrides);
  const matrixPrice = getEffectivePrice(
    "endgame.Matrix",
    ENDGAME_MODE_PRICES.Matrix,
    priceOverrides,
  );

  const hasSocialProof = stats.totalCompletedOrders >= 5 || testimonials.length > 0;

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
        <div
          aria-hidden="true"
          className="obsidian-atmosphere pointer-events-none fixed inset-0 z-0"
        />
        <SceneMount />

        <div className="relative z-10 min-h-screen w-full overflow-x-clip flex flex-col">
          {/* ─── SECTION 1: HERO EDITORIAL + KARTU PROMO DINAMIS ─── */}
          <section
            id="hero"
            className="relative z-10 w-full min-h-[100svh] flex items-center pt-24 pb-20"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(62%_56%_at_26%_50%,rgba(9,11,16,0.8)_0%,rgba(9,11,16,0.38)_55%,transparent_100%)]"
            />
            <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8">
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
                      className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] active:scale-[0.98] px-6 py-3.5 text-sm sm:text-base font-bold text-[#090B10] transition-all"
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
                      <Lock className="h-4 w-4 text-[#E5B95C]" />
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
                  <div className="rounded-2xl border border-[#E5B95C]/30 bg-[#11151E]/92 backdrop-blur-md p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/45">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5B95C]/30 bg-[#E5B95C]/10 px-2.5 py-1 text-[11px] font-semibold text-[#E5B95C]">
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
                          <span className="font-mono text-base font-bold tracking-wider text-[#E5B95C]">
                            {activePromo.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyPromo(activePromo.code)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#181E2B] hover:border-[#E5B95C]/50 px-3 py-1.5 text-xs font-semibold text-[#F4F2EC] transition-colors cursor-pointer"
                          >
                            {copiedCode ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-[#E5B95C]" />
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
                        <span className="font-mono text-base font-bold text-[#E5B95C] tabular-nums">
                          Rp 6.000
                        </span>
                      </div>
                    )}

                    <Link
                      href={activePromo ? "/dashboard" : "/dashboard?tab=eksplorasi"}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#181E2B] hover:border-[#E5B95C]/50 hover:text-[#E5B95C] py-3 px-4 text-xs sm:text-sm font-bold text-[#F4F2EC] transition-colors"
                    >
                      <span>
                        {activePromo ? "Pakai Promo di Katalog" : "Cek Harga Eksplorasi & Quest"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>

          {/* ─── SECTION 2: INFINITE HORIZONTAL SERVICE CAROUSEL + CAPABILITY MARQUEE (ZEN-Inspired) ─── */}
          <ServiceCarouselShowcase
            maintDailyPrice={maintDailyPrice}
            matrixPrice={matrixPrice}
            activePromo={activePromo}
          />

          {/* ─── SECTION 3: ALUR 3 LANGKAH + BUKTI KEPERCAYAAN (Tanpa Angka 0) ─── */}
          <section
            id="alur"
            className="relative z-10 w-full border-t border-white/[0.08] bg-[#0C1018]/94 py-20"
          >
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
              <div className="max-w-xl space-y-2.5">
                <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
                  Tiga langkah dari order sampai bukti selesai.
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                {WORKFLOW_STEPS.map((step, idx) => (
                  <motion.div
                    key={step.num}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.24, delay: idx * 0.06, ease: [0.23, 1, 0.32, 1] }}
                    className="space-y-2.5 border-t border-white/[0.1] pt-5"
                  >
                    <span className="font-mono text-xs font-bold text-[#E5B95C] tabular-nums">
                      {step.num}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-[#F4F2EC]">{step.title}</h3>
                    <p className="text-sm text-[#9CA6BA] leading-relaxed">{step.body}</p>
                  </motion.div>
                ))}
              </div>

              {/* Kondisional Social Proof: hanya tampilkan angka & ulasan bila ada data selesai nyata */}
              {hasSocialProof ? (
                <div className="space-y-6 pt-4 border-t border-white/[0.08]">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h3 className="text-lg font-bold text-[#F4F2EC]">Ulasan Pelanggan Terbaru</h3>
                    <div className="flex items-center gap-5 text-sm">
                      <span className="font-mono font-bold text-[#F4F2EC] tabular-nums">
                        <CountUp to={stats.totalCompletedOrders} />{" "}
                        <span className="font-sans font-normal text-xs text-[#9CA6BA]">
                          pesanan selesai
                        </span>
                      </span>
                      {stats.avgRating !== null && (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#E5B95C] tabular-nums">
                          {stats.avgRating.toFixed(1)}
                          <Star className="h-4 w-4 fill-[#E5B95C] text-[#E5B95C]" />
                        </span>
                      )}
                    </div>
                  </div>

                  {testimonials.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {testimonials.slice(0, 3).map((t) => (
                        <article
                          key={t.idShort}
                          className="rounded-2xl border border-white/[0.08] bg-[#11151E] p-5 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#F4F2EC]">
                                {t.customerMask}
                              </span>
                              {t.rating !== null && (
                                <div
                                  className="flex items-center gap-0.5"
                                  aria-label={`Rating ${t.rating} dari 5`}
                                >
                                  {Array.from({ length: 5 }).map((_, idx) => (
                                    <Star
                                      key={idx}
                                      className={`h-3.5 w-3.5 ${
                                        idx < t.rating!
                                          ? "fill-[#E5B95C] text-[#E5B95C]"
                                          : "text-white/15"
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                            <p className="text-xs font-medium text-[#2DD4BF]">{t.serviceSummary}</p>
                            {t.reviewText && (
                              <p className="text-sm text-[#9CA6BA] leading-relaxed">
                                &ldquo;{t.reviewText}&rdquo;
                              </p>
                            )}
                            {t.proofImageUrl && (
                              <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-white/[0.08] bg-[#090B10]">
                                <Image
                                  src={t.proofImageUrl}
                                  alt={`Bukti selesai pesanan #${t.idShort}`}
                                  fill
                                  sizes="(max-width: 768px) 100vw, 33vw"
                                  className="object-cover"
                                />
                                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-[#090B10]/85 px-2 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
                                  <ImageIcon className="h-3 w-3" />
                                  Terverifikasi
                                </span>
                              </div>
                            )}
                          </div>
                          <span className="text-[11px] text-[#667085] font-mono pt-2 border-t border-white/[0.06]">
                            #{t.idShort}
                          </span>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/[0.08] bg-[#11151E] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-[#2DD4BF] shrink-0 mt-0.5" />
                    <p className="text-sm text-[#C3CBD9] leading-relaxed">
                      Setiap pesanan dilengkapi{" "}
                      <strong className="text-[#F4F2EC]">invoice privat terikat akun Google</strong>{" "}
                      serta bukti screenshot hasil pengerjaan sebelum status ditandai selesai.
                    </p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E5B95C]/40 bg-[#E5B95C]/10 hover:bg-[#E5B95C]/20 px-4 py-2 text-xs font-bold text-[#E5B95C] transition-colors shrink-0"
                  >
                    <span>Coba Hitung Harga</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* ─── SECTION 4: FAQ MINI (3 PERTANYAAN KRITIS) + CTA PENUTUP ─── */}
          <section
            id="faq"
            className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10]/96 py-20"
          >
            <div className="w-full max-w-4xl mx-auto px-5 sm:px-8 space-y-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F4F2EC]">
                Pertanyaan yang sering ditanyakan.
              </h2>

              <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#11151E]">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4.5 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                      >
                        <span className="text-sm sm:text-base font-semibold text-[#F4F2EC]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#9CA6BA] transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-[#E5B95C]" : ""
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="content"
                            initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 sm:px-6 pb-5 text-sm text-[#9CA6BA] leading-relaxed">
                              {item.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#E5B95C]/25 bg-[#11151E] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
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
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] px-6 py-3 text-sm font-bold text-[#090B10] transition-colors shrink-0"
                >
                  <span>Pilih Layanan Sekarang</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </>
    </SmoothScroll>
  );
}
