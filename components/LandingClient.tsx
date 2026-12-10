"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  CreditCard,
  Hammer,
  ImageIcon,
  Lock,
  MessageSquare,
  ShieldCheck,
  Star,
  Swords,
} from "lucide-react";
import { SceneMount } from "@/components/three/SceneMount";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { CountUp } from "@/components/motion/CountUp";
import {
  ECHO_BUILD_PRICE,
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

interface QuickEstimateItem {
  id: string;
  title: string;
  subtitle: string;
  priceKey: string;
  defaultPrice: number;
  href: string;
  ctaLabel: string;
}

const QUICK_ESTIMATE_ITEMS: QuickEstimateItem[] = [
  {
    id: "maint-weekly",
    title: "Rawat Akun Mingguan",
    subtitle: "7 hari Daily Activity 100 + 240 Waveplate",
    priceKey: "maintenance.weekly",
    defaultPrice: 85000,
    href: "/dashboard?tab=maintenance",
    ctaLabel: "Atur Paket Maintenance",
  },
  {
    id: "build-echo",
    title: "Build Echo Stats",
    subtitle: "Farming & tuning sub-stat 1 Resonator",
    priceKey: "build.echoBuild",
    defaultPrice: ECHO_BUILD_PRICE,
    href: "/dashboard?tab=build",
    ctaLabel: "Buka Kalkulator Build",
  },
  {
    id: "endgame-toa",
    title: "Tower of Adversity (1 Tim)",
    subtitle: "Clear penuh sesuai roster akun",
    priceKey: "endgame.ToA",
    defaultPrice: ENDGAME_MODE_PRICES.ToA,
    href: "/dashboard/planner?mode=ToA",
    ctaLabel: "Susun Tim di Planner",
  },
  {
    id: "endgame-whiwa",
    title: "Whimpering Wastes (1 Tim)",
    subtitle: "Target skor penuh reward Astrite",
    priceKey: "endgame.Whiwa",
    defaultPrice: ENDGAME_MODE_PRICES.Whiwa,
    href: "/dashboard/planner?mode=Whiwa",
    ctaLabel: "Susun Tim di Planner",
  },
];

const SECURITY_PILLARS = [
  {
    icon: Lock,
    title: "Tanpa Simpan Password",
    body: "Website tidak pernah meminta atau menyimpan password akun game Anda. Koordinasi login/OTP dilakukan langsung via WhatsApp saat giliran pengerjaan.",
  },
  {
    icon: ShieldCheck,
    title: "100% Manual, Anti-Cheat",
    body: "Setiap quest, eksplorasi, dan clear End-Game dimainkan langsung oleh tim booster manusia tanpa makro, bot, atau modifikasi file game.",
  },
  {
    icon: MessageSquare,
    title: "Progres & Invoice Privat",
    body: "Setiap transaksi terikat ke akun Google Anda. Anda dapat memantau persentase progres, bukti screenshot selesai, dan status pesanan kapan saja.",
  },
  {
    icon: CreditCard,
    title: "Pembayaran Resmi Midtrans",
    body: "Nominal tagihan selalu dihitung ulang di server dan dibayar melalui gateway Midtrans (QRIS, E-Wallet, Virtual Account, Transfer Bank).",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    title: "Pilih layanan & lihat harga pasti",
    body: "Susun satu layanan atau gabungkan beberapa layanan sekaligus di Keranjang. Seluruh harga dan diskon promo dihitung transparan di server.",
  },
  {
    title: "Masuk Google & bayar via Midtrans",
    body: "Setiap transaksi terikat ke akun Google Anda untuk melindungi privasi invoice. Mendukung QRIS, E-Wallet, Virtual Account, dan Transfer Bank.",
  },
  {
    title: "Pantau progres hingga bukti selesai",
    body: "Booster menghubungi WhatsApp Anda untuk koordinasi OTP dan memperbarui progres pengerjaan secara berkala hingga 100% selesai.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Apakah saya harus mengetik password akun game di website?",
    a: "Tidak pernah. Form pemesanan hanya meminta email akun game, server, dan nomor WhatsApp aktif. Setelah pembayaran lunas, tim booster Apiao Boost akan menghubungi Anda melalui WhatsApp untuk koordinasi login/OTP secara aman.",
  },
  {
    q: "Apakah pengerjaan joki aman dari risiko banned?",
    a: "Semua layanan dikerjakan 100% manual oleh tim booster berpengalaman tanpa cheat, skrip, makro, atau aplikasi pihak ketiga. Anda juga dapat mencantumkan jadwal jam main agar sesi login tidak bertabrakan.",
  },
  {
    q: "Berapa lama estimasi waktu pengerjaan?",
    a: "Estimasi bergantung pada jenis layanan dan antrean aktif (dapat dilihat di tombol CS WhatsApp). Maintenance harian diproses di hari yang sama, sedangkan eksplorasi penuh atau End-Game biasanya selesai dalam 1–2 hari kerja.",
  },
  {
    q: "Bolehkah saya login ke game saat proses joki sedang berlangsung?",
    a: "Sebaiknya tunggu konfirmasi selesai dari booster di WhatsApp agar sesi tidak terputus di tengah dungeon atau puzzle. Jika ingin login sementara, cukup kabari booster melalui WhatsApp.",
  },
  {
    q: "Bagaimana cara memantau status pesanan setelah bayar?",
    a: "Setelah pembayaran terverifikasi, Anda bisa melihat progres langsung melalui halaman Pesanan Saya (login Google) atau memasukkan Order ID pada halaman Lacak Pesanan.",
  },
] as const;

export default function LandingClient({
  stats,
  testimonials,
  priceOverrides,
}: {
  stats: PublicStatsDTO;
  testimonials: PublicTestimonialDTO[];
  priceOverrides?: PriceOverrideMap;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedIds, setSelectedIds] = useState<string[]>([
    "maint-weekly",
    "build-echo",
  ]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleEstimateItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const pricedQuickItems = useMemo(
    () =>
      QUICK_ESTIMATE_ITEMS.map((item) => ({
        ...item,
        price: getEffectivePrice(item.priceKey, item.defaultPrice, priceOverrides),
      })),
    [priceOverrides],
  );

  const selectedItems = useMemo(
    () => pricedQuickItems.filter((item) => selectedIds.includes(item.id)),
    [pricedQuickItems, selectedIds],
  );

  const quickTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price, 0),
    [selectedItems],
  );

  const primaryQuickHref =
    selectedItems.length === 1 ? selectedItems[0].href : "/dashboard";
  const primaryQuickCta =
    selectedItems.length === 1
      ? selectedItems[0].ctaLabel
      : selectedItems.length > 1
        ? `Lanjutkan ${selectedItems.length} Layanan di Katalog`
        : "Buka Kalkulator Lengkap";

  const maintDailyPrice = getEffectivePrice("maintenance.daily", 15000, priceOverrides);
  const matrixPrice = getEffectivePrice("endgame.Matrix", ENDGAME_MODE_PRICES.Matrix, priceOverrides);

  return (
    <SmoothScroll>
      <>
        <div
          aria-hidden="true"
          className="obsidian-atmosphere pointer-events-none fixed inset-0 z-0"
        />
        <SceneMount />

        <div className="relative z-10 min-h-screen w-full overflow-x-clip flex flex-col">
          {/* ─── HERO (Persuade Mode: Gelombang Resonansi 3D + Mini-Kalkulator Interaktif) ─── */}
          <section
            id="hero"
            className="relative z-10 w-full min-h-[calc(100vh-1rem)] flex items-center pt-24 pb-20"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_26%_50%,rgba(9,11,16,0.78)_0%,rgba(9,11,16,0.35)_55%,transparent_100%)]"
            />
            <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
              >
                {/* Kiri: Headline & CTA */}
                <div className="lg:col-span-7 flex flex-col items-start text-left">
                  <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.03em] leading-[1.08] text-[#F4F2EC] text-balance">
                    Joki Wuthering Waves yang transparan, aman, dan selesai tepat waktu.
                  </h1>
                  <p className="mt-6 text-base sm:text-lg text-[#C3CBD9] leading-relaxed max-w-xl">
                    Dikerjakan 100% manual oleh tim booster berpengalaman tanpa cheat atau makro. Hitung biaya otomatis sebelum bayar, tanpa pernah menyimpan password akun game di website.
                  </p>

                  <div className="mt-9 flex flex-wrap items-center gap-3.5">
                    <Link
                      href="/dashboard"
                      className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] active:scale-[0.98] px-6 py-3.5 text-sm sm:text-base font-bold text-[#090B10] transition-all"
                    >
                      <span>Buka Katalog &amp; Harga</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/lacak-pesanan"
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/[0.14] bg-[#11151E]/85 hover:border-white/[0.28] hover:bg-[#181E2B] px-5 py-3.5 text-sm sm:text-base font-semibold text-[#F4F2EC] transition-colors"
                    >
                      Lacak Pesanan
                    </Link>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-[#9CA6BA]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" />
                      100% Manual · Anti-Cheat
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-4 w-4 text-[#E5B95C]" />
                      Tanpa Simpan Password
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2DD4BF]" />
                      Pembayaran Resmi Midtrans
                    </span>
                  </div>
                </div>

                {/* Kanan: Mini-Kalkulator Estimasi Cepat (Interaktif Real-Time) */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-white/[0.1] bg-[#11151E]/92 backdrop-blur-md p-5 sm:p-6 space-y-5 shadow-2xl shadow-black/40">
                    <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                      <div>
                        <p className="text-sm font-bold text-[#F4F2EC]">
                          Estimasi Cepat Layanan
                        </p>
                        <p className="text-xs text-[#9CA6BA] mt-0.5">
                          Klik layanan di bawah untuk simulasi harga live
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF]">
                        Harga Live
                      </span>
                    </div>

                    <div className="space-y-2" role="group" aria-label="Pilih layanan simulasi">
                      {pricedQuickItems.map((item) => {
                        const checked = selectedIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={checked}
                            onClick={() => toggleEstimateItem(item.id)}
                            className={`w-full text-left flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors duration-150 cursor-pointer ${
                              checked
                                ? "border-[#E5B95C]/50 bg-[#E5B95C]/[0.08]"
                                : "border-white/[0.06] bg-[#090B10]/55 hover:border-white/15 hover:bg-[#181E2B]/70"
                            }`}
                          >
                            <span className="flex items-start gap-2.5 min-w-0">
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                  checked
                                    ? "border-[#E5B95C] bg-[#E5B95C] text-[#090B10]"
                                    : "border-white/25"
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-sm font-medium text-[#F4F2EC] leading-snug">
                                  {item.title}
                                </span>
                                <span className="block text-[11px] text-[#9CA6BA] mt-0.5 truncate">
                                  {item.subtitle}
                                </span>
                              </span>
                            </span>
                            <span
                              className={`shrink-0 text-xs sm:text-sm font-semibold font-mono tabular-nums ${
                                checked ? "text-[#E5B95C]" : "text-[#9CA6BA]"
                              }`}
                            >
                              {formatRupiah(item.price)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-[#E5B95C]/25 bg-[#090B10]/85 px-4 py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="block text-xs font-medium text-[#9CA6BA]">
                          Estimasi Total ({selectedItems.length} dipilih)
                        </span>
                      </div>
                      <span className="text-xl font-bold font-mono text-[#E5B95C] tabular-nums">
                        {formatRupiah(quickTotal)}
                      </span>
                    </div>

                    <Link
                      href={primaryQuickHref}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#181E2B] hover:border-[#E5B95C]/50 hover:text-[#E5B95C] py-3 px-4 text-xs sm:text-sm font-bold text-[#F4F2EC] transition-colors"
                    >
                      <span>{primaryQuickCta}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>

          {/* ─── BENTO GRID LAYANAN ASIMETRIS (12-kolom editorial, zero nested cards) ─── */}
          <section
            id="layanan"
            className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10]/92 py-24"
          >
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="max-w-2xl space-y-3">
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
                    Semua kebutuhan progres akun dalam satu kalkulator.
                  </h2>
                  <p className="text-sm sm:text-base text-[#9CA6BA] leading-relaxed">
                    Pilih per area, per tingkat ascension, atau gabungkan beberapa layanan sekaligus dalam satu keranjang pembayaran.
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E5B95C] hover:text-[#EFC974] transition-colors shrink-0"
                >
                  <span>Lihat semua katalog</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Bento 1 (Featured Wide): Eksplorasi Map & Quest */}
                <Link
                  href="/dashboard?tab=eksplorasi"
                  className="lg:col-span-7 group flex flex-col justify-between rounded-2xl border border-[#E5B95C]/25 bg-[#11151E] p-6 sm:p-8 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E5B95C]/55"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5B95C]/25 bg-[#E5B95C]/10 text-[#E5B95C]">
                        <Compass className="h-5 w-5" />
                      </div>
                      <span className="rounded-md border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-1 text-xs font-semibold text-[#2DD4BF]">
                        Diskon 10% Full Sub-Region
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#F4F2EC] group-hover:text-[#E5B95C] transition-colors">
                      Eksplorasi Map 100% &amp; Penyelesaian Quest
                    </h3>
                    <p className="mt-3 text-sm text-[#9CA6BA] leading-relaxed max-w-xl">
                      Bersihkan eksplorasi region Huanglong, Rinascita, hingga Main Quest, Companion Story, dan Side Quest. Pilih area satuan atau borong satu sub-region penuh untuk potongan harga otomatis.
                    </p>
                  </div>

                  <div className="mt-8 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold font-mono text-[#E5B95C] tabular-nums">
                      Mulai Rp 6.000
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F4F2EC] group-hover:text-[#E5B95C] transition-colors">
                      <span>Buka Katalog Eksplorasi</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>

                {/* Bento 2: Build Karakter & Echo */}
                <Link
                  href="/dashboard?tab=build"
                  className="lg:col-span-5 group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#11151E] p-6 sm:p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E5B95C]/45"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-[#090B10] text-[#E5B95C]">
                        <Hammer className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-semibold font-mono text-[#E5B95C] tabular-nums">
                        Hitung per tahap
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#F4F2EC] group-hover:text-[#E5B95C] transition-colors">
                      Build Karakter &amp; Farming Echo
                    </h3>
                    <p className="mt-2.5 text-sm text-[#9CA6BA] leading-relaxed">
                      Naikkan Ascension Resonator &amp; Weapon Rank 1–6, upgrade Forte Lv. 10, hingga optimasi sub-stat Echo sesuai kebutuhan tim.
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/[0.06] inline-flex items-center gap-1.5 text-xs font-bold text-[#F4F2EC] group-hover:text-[#E5B95C] transition-colors">
                    <span>Atur Build Resonator</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>

                {/* Bento 3: Maintenance Akun */}
                <Link
                  href="/dashboard?tab=maintenance"
                  className="lg:col-span-5 group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#11151E] p-6 sm:p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E5B95C]/45"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-[#090B10] text-[#E5B95C]">
                        <Calendar className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-semibold font-mono text-[#E5B95C] tabular-nums">
                        Mulai {formatRupiah(maintDailyPrice)}/hari
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#F4F2EC] group-hover:text-[#E5B95C] transition-colors">
                      Maintenance Akun Harian–Bulanan
                    </h3>
                    <p className="mt-2.5 text-sm text-[#9CA6BA] leading-relaxed">
                      Daily Activity 100/100, klaim 60 Astrite, dan habiskan 240 Waveplates rutin setiap hari agar progres akun tidak tertinggal.
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/[0.06] inline-flex items-center gap-1.5 text-xs font-bold text-[#F4F2EC] group-hover:text-[#E5B95C] transition-colors">
                    <span>Pilih Durasi Maintenance</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>

                {/* Bento 4 (Wide): End-Game Team Planner */}
                <Link
                  href="/dashboard/planner"
                  className="lg:col-span-7 group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#11151E] p-6 sm:p-8 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF]/45"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                        <Swords className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-semibold font-mono text-[#E5B95C] tabular-nums">
                        Mulai {formatRupiah(matrixPrice)}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#F4F2EC] group-hover:text-[#2DD4BF] transition-colors">
                      End-Game Team Planner Interaktif
                    </h3>
                    <p className="mt-3 text-sm text-[#9CA6BA] leading-relaxed max-w-xl">
                      Susun sendiri komposisi tim berdasarkan roster karakter akun Anda dengan sistem perhitungan Vigor otomatis, atau pilih boss target Tactical Hologram.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {["Tower of Adversity", "Whimpering Wastes", "Matrix", "Tactical Hologram"].map(
                        (mode) => (
                          <span
                            key={mode}
                            className="rounded-md border border-white/[0.08] bg-[#090B10] px-2.5 py-1 text-[11px] font-medium text-[#9CA6BA]"
                          >
                            {mode}
                          </span>
                        ),
                      )}
                    </div>
                  </div>

                  <div className="mt-7 pt-4 border-t border-white/[0.06] inline-flex items-center gap-1.5 text-xs font-bold text-[#F4F2EC] group-hover:text-[#2DD4BF] transition-colors">
                    <span>Buka Team Planner</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              </div>
            </div>
          </section>

          {/* ─── BLOK JAMINAN KEAMANAN AKUN ─── */}
          <section
            id="keamanan"
            className="relative z-10 w-full border-t border-white/[0.08] bg-[#0C1018]/94 py-24"
          >
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
              <div className="max-w-2xl space-y-3">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
                  Dirancang untuk menjaga keamanan akun dan privasi transaksi Anda.
                </h2>
                <p className="text-sm sm:text-base text-[#9CA6BA] leading-relaxed">
                  Standar operasional Apiao Boost memastikan Anda selalu memegang kendali penuh atas kredensial akun game.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {SECURITY_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="rounded-2xl border border-white/[0.08] bg-[#11151E] p-6 space-y-3.5"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#090B10] text-[#2DD4BF]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-bold text-[#F4F2EC]">{pillar.title}</h3>
                      <p className="text-xs sm:text-sm text-[#9CA6BA] leading-relaxed">
                        {pillar.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ─── ALUR KERJA (3 langkah sejajar, lugas) ─── */}
          <section
            id="alur"
            className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10]/94 py-24"
          >
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
              <div className="max-w-2xl space-y-3">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
                  Alur pemesanan yang jelas dari awal sampai selesai.
                </h2>
                <p className="text-sm sm:text-base text-[#9CA6BA] leading-relaxed">
                  Tiga langkah sederhana dari pemilihan layanan sampai bukti pengerjaan terkirim di invoice Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {WORKFLOW_STEPS.map((step, idx) => (
                  <div key={step.title} className="space-y-3 border-t border-white/[0.1] pt-5">
                    <span className="font-mono text-xs font-bold text-[#E5B95C] tabular-nums">
                      Langkah 0{idx + 1}
                    </span>
                    <h3 className="text-lg font-bold text-[#F4F2EC]">{step.title}</h3>
                    <p className="text-sm text-[#9CA6BA] leading-relaxed">{step.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ─── STATISTIK LIVE & ULASAN PELANGGAN (Data live DB, PII disensor ketat) ─── */}
          <section
            id="testimoni"
            className="relative z-10 w-full border-t border-white/[0.08] bg-[#0C1018]/94 py-24"
          >
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-xl space-y-3">
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
                    Rekam jejak langsung dari database pesanan.
                  </h2>
                  <p className="text-sm text-[#9CA6BA] leading-relaxed">
                    Angka di samping ditarik langsung dari pesanan berstatus selesai, tanpa testimoni palsu dan tanpa menampilkan identitas pribadi pelanggan.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-6 border-t md:border-t-0 pt-4 md:pt-0 border-white/[0.08]">
                  <div>
                    <p className="text-3xl font-bold font-mono text-[#F4F2EC] tabular-nums">
                      <CountUp to={stats.totalCompletedOrders} />
                    </p>
                    <p className="text-xs text-[#9CA6BA] mt-0.5">Pesanan Selesai</p>
                  </div>
                  <div className="h-10 w-px bg-white/[0.1]" aria-hidden="true" />
                  <div>
                    <p className="text-3xl font-bold font-mono text-[#E5B95C] tabular-nums flex items-center gap-1.5">
                      {stats.avgRating !== null ? stats.avgRating.toFixed(1) : "—"}
                      <Star className="h-5 w-5 fill-[#E5B95C] text-[#E5B95C]" />
                    </p>
                    <p className="text-xs text-[#9CA6BA] mt-0.5">
                      {stats.ratingCount > 0 ? `Dari ${stats.ratingCount} ulasan` : "Rating Pelanggan"}
                    </p>
                  </div>
                </div>
              </div>

              {testimonials.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#11151E] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="space-y-1.5 max-w-lg">
                    <h3 className="text-base font-bold text-[#F4F2EC]">
                      Ulasan pelanggan tampil otomatis setelah pesanan selesai
                    </h3>
                    <p className="text-sm text-[#9CA6BA]">
                      Setiap pelanggan yang pesanannya telah selesai dapat memberikan rating 1–5 dan ulasan langsung melalui halaman Invoice miliknya.
                    </p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] px-5 py-3 text-sm font-bold text-[#090B10] transition-colors shrink-0"
                  >
                    <span>Pesan Sekarang</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {testimonials.map((t) => (
                    <article
                      key={t.idShort}
                      className="rounded-2xl border border-white/[0.08] bg-[#11151E] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F4F2EC]">{t.customerMask}</span>
                          {t.rating !== null && (
                            <div className="flex items-center gap-0.5" aria-label={`Rating ${t.rating} dari 5`}>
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

                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-[#667085] font-mono">
                        <span>#{t.idShort}</span>
                        {t.completedAtIso && (
                          <span>
                            {new Date(t.completedAtIso).toLocaleDateString("id-ID", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ─── FAQ RINGKAS (Akordeon Aksesibel) ─── */}
          <section
            id="faq"
            className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10]/96 py-24"
          >
            <div className="w-full max-w-4xl mx-auto px-5 sm:px-8 space-y-10">
              <div className="space-y-3">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
                  Pertanyaan yang sering diajukan.
                </h2>
                <p className="text-sm sm:text-base text-[#9CA6BA]">
                  Jawaban singkat mengenai keamanan akun, proses login OTP, dan alur pengerjaan di Apiao Boost.
                </p>
              </div>

              <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#11151E]">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-5 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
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
                      {isOpen && (
                        <div className="px-5 sm:px-6 pb-5 text-sm text-[#9CA6BA] leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* CTA Penutup */}
              <div className="rounded-2xl border border-[#E5B95C]/25 bg-[#11151E] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-bold text-[#F4F2EC]">
                    Siap bereskan target akun Anda hari ini?
                  </h3>
                  <p className="text-sm text-[#9CA6BA]">
                    Hitung estimasi layanan tanpa biaya tersembunyi di kalkulator Apiao Boost.
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] px-6 py-3 text-sm font-bold text-[#090B10] transition-colors shrink-0"
                >
                  <span>Buka Katalog</span>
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
