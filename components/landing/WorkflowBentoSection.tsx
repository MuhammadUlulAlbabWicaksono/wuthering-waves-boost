"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  Gamepad2,
  KeyRound,
  Layers,
  Lock,
  MessageSquareLock,
  ShieldCheck,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { SectionReveal } from "@/components/motion/SectionReveal";
import { cn } from "@/lib/utils";
import type { PublicStatsDTO } from "@/components/LandingClient";

interface WorkflowStep {
  num: string;
  title: string;
  badge: string;
  summary: string;
  detail: string;
  highlights: readonly string[];
  icon: typeof Layers;
}

const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    num: "01",
    title: "Pilih Layanan & Total Pasti",
    badge: "Kalkulator Real-Time",
    summary: "Susun satu layanan atau gabungkan beberapa paket sekaligus di keranjang.",
    detail:
      "Semua harga dihitung transparan langsung dari katalog Apiao Boost. Diskon full sub-region dan kode promo otomatis terpotong sebelum checkout.",
    highlights: ["Tanpa biaya tersembunyi", "Bisa gabung banyak layanan"],
    icon: Layers,
  },
  {
    num: "02",
    title: "Login Google & Bayar Midtrans",
    badge: "Midtrans Resmi",
    summary: "Invoice terkunci privat ke akun Google Anda dengan pembayaran otomatis.",
    detail:
      "Mendukung QRIS, E-Wallet, Virtual Account, dan Transfer Bank. Status pembayaran terverifikasi sistem secara instan tanpa perlu kirim bukti transfer manual.",
    highlights: ["QRIS, VA & E-Wallet", "Verifikasi sistem otomatis"],
    icon: CreditCard,
  },
  {
    num: "03",
    title: "Koordinasi OTP WA & Bukti Selesai",
    badge: "Protokol OTP Aktif",
    summary: "Booster menghubungi WhatsApp Anda untuk sesi login lalu kirim bukti beres.",
    detail:
      "Tidak ada password yang disimpan di website. Setelah target tercapai, bukti screenshot progres dan penyelesaian langsung diunggah ke invoice Anda.",
    highlights: ["Login via OTP WhatsApp", "Screenshot bukti di invoice"],
    icon: MessageSquareLock,
  },
] as const;

export default function WorkflowBentoSection({ stats }: { stats: PublicStatsDTO }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const activeStep = WORKFLOW_STEPS[activeIndex] ?? WORKFLOW_STEPS[0];
  const ActiveIcon = activeStep.icon;

  return (
    <section
      id="alur"
      className="relative z-20 w-full overflow-x-clip bg-[#0C1018]/95 py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
      />

      <div className="mx-auto w-full max-w-6xl space-y-10 px-5 sm:space-y-12 sm:px-8">
        {/* Header */}
        <SectionReveal className="max-w-2xl space-y-3">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#D1A450]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D1A450]" aria-hidden="true" />
            Alur &amp; Standar Keamanan
          </p>
          <h2 className="text-balance text-2xl font-bold tracking-[-0.025em] text-[#F4F2EC] sm:text-4xl">
            Tiga langkah terukur, dijaga standar sistem.
          </h2>
          <p className="text-sm leading-relaxed text-[#9CA6BA] sm:text-base">
            Dari memilih paket sampai bukti selesai, setiap tahap dirancang transparan tanpa
            menyimpan kredensial akun Anda di web.
          </p>
        </SectionReveal>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-6 lg:grid-cols-12">
          {/* Tile 1: Large Interactive Stepper (md:col-span-6 lg:col-span-7) */}
          <SectionReveal delay={0.02} className="min-w-0 md:col-span-6 lg:col-span-7">
            <SpotlightCard
              spotlightColor="gold"
              className="h-full p-5 sm:p-6"
            >
              <div className="flex h-full flex-col justify-between gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9CA6BA]">
                    Alur Pemesanan Interaktif
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1A450]/30 bg-[#D1A450]/10 px-2.5 py-1 text-[11px] font-semibold text-[#D1A450]">
                    Langkah {activeStep.num} / 03
                  </span>
                </div>

                {/* Step Selector Buttons */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {WORKFLOW_STEPS.map((step, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={step.num}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setActiveIndex(idx)}
                        className={cn(
                          "group/step flex min-w-0 flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all duration-200 cursor-pointer",
                          isActive
                            ? "border-[#D1A450]/60 bg-[#181E2B] shadow-[0_0_24px_-12px_rgba(209, 164, 80,0.45)]"
                            : "border-white/[0.08] bg-[#090B10]/70 hover:border-white/[0.16] hover:bg-[#181E2B]/60",
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={cn(
                              "font-mono text-xs font-bold tabular-nums transition-colors",
                              isActive ? "text-[#D1A450]" : "text-[#667085] group-hover/step:text-[#C3CBD9]",
                            )}
                          >
                            {step.num}
                          </span>
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full transition-colors",
                              isActive ? "bg-[#D1A450]" : "bg-white/[0.12]",
                            )}
                            aria-hidden="true"
                          />
                        </div>
                        <span
                          className={cn(
                            "text-xs font-semibold leading-snug sm:text-[13px]",
                            isActive ? "text-[#F4F2EC]" : "text-[#C3CBD9]",
                          )}
                        >
                          {step.title}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Step Detail Panel */}
                <div className="rounded-xl border border-white/[0.08] bg-[#090B10]/85 p-4 sm:p-5">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeStep.num}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={{ duration: prefersReducedMotion ? 0.12 : 0.2, ease: "easeOut" }}
                      className="space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D1A450]/30 bg-[#D1A450]/10 text-[#D1A450]">
                            <ActiveIcon className="h-4 w-4" />
                          </span>
                          <h3 className="text-sm font-bold text-[#F4F2EC] sm:text-base">
                            {activeStep.title}
                          </h3>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                          {activeStep.badge}
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-[#C3CBD9] sm:text-sm">
                        {activeStep.detail}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-[#9CA6BA]">
                        {activeStep.highlights.map((item) => (
                          <span key={item} className="inline-flex items-center gap-1.5">
                            <span
                              className="h-1 w-1 rounded-full bg-[#D1A450]"
                              aria-hidden="true"
                            />
                            {item}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </SpotlightCard>
          </SectionReveal>

          {/* Tile 2: Zero Password Protocol (md:col-span-3 lg:col-span-5) */}
          <SectionReveal delay={0.06} className="min-w-0 md:col-span-3 lg:col-span-5">
            <SpotlightCard
              spotlightColor="teal"
              className="h-full p-5 sm:p-6"
            >
              <div className="flex h-full flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                      <KeyRound className="h-5 w-5" />
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3 py-1 text-[11px] font-semibold text-[#2DD4BF]">
                      <span className="relative flex h-2 w-2" aria-hidden="true">
                        {!prefersReducedMotion && (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2DD4BF] opacity-75" />
                        )}
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2DD4BF]" />
                      </span>
                      Protokol OTP Aktif
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg font-bold tracking-tight text-[#F4F2EC]">
                      Zero Password di Website
                    </h3>
                    <p className="text-sm leading-relaxed text-[#9CA6BA]">
                      Formulir order tidak pernah meminta atau menyimpan password akun game Anda.
                      Koordinasi sesi login dilakukan langsung via WhatsApp dengan kode OTP.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 border-t border-white/[0.08] pt-4">
                  <div className="rounded-xl border border-white/[0.06] bg-[#090B10]/80 px-3 py-2.5">
                    <p className="font-mono text-sm font-bold text-[#2DD4BF] tabular-nums">0%</p>
                    <p className="text-[11px] text-[#9CA6BA]">Password disimpan</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#090B10]/80 px-3 py-2.5">
                    <p className="font-mono text-sm font-bold text-[#F4F2EC]">Direct WA</p>
                    <p className="text-[11px] text-[#9CA6BA]">Verifikasi OTP</p>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </SectionReveal>

          {/* Tile 3: 100% Manual Booster (md:col-span-3 lg:col-span-4) */}
          <SectionReveal delay={0.1} className="min-w-0 md:col-span-3 lg:col-span-4">
            <SpotlightCard
              spotlightColor="gold"
              className="h-full p-5 sm:p-6"
            >
              <div className="flex h-full flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D1A450]/30 bg-[#D1A450]/10 text-[#D1A450]">
                      <Gamepad2 className="h-5 w-5" />
                    </span>
                    <span className="rounded-md border border-white/[0.08] bg-[#181E2B] px-2.5 py-1 text-[11px] font-medium text-[#C3CBD9]">
                      Anti-Cheat &amp; Macro
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg font-bold tracking-tight text-[#F4F2EC]">
                      100% Manual Booster
                    </h3>
                    <p className="text-sm leading-relaxed text-[#9CA6BA]">
                      Seluruh pengerjaan dimainkan manual oleh pemain berpengalaman tanpa skrip,
                      bot, atau software ilegal apa pun.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#090B10]/80 p-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D1A450]" />
                  <p className="text-xs leading-relaxed text-[#C3CBD9]">
                    Tulis <span className="font-semibold text-[#F4F2EC]">catatan jam main</span>{" "}
                    saat checkout agar jadwal booster tidak bentrok dengan waktu login Anda.
                  </p>
                </div>
              </div>
            </SpotlightCard>
          </SectionReveal>

          {/* Tile 4: Invoice Privat & Bukti Screenshot (md:col-span-6 lg:col-span-8) */}
          <SectionReveal delay={0.14} className="min-w-0 md:col-span-6 lg:col-span-8">
            <SpotlightCard
              spotlightColor="gold"
              className="h-full p-5 sm:p-6"
            >
              <div className="flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D1A450]/30 bg-[#D1A450]/10 px-2.5 py-1 text-[11px] font-semibold text-[#D1A450]">
                      <Lock className="h-3.5 w-3.5" />
                      Invoice Privat Google
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#181E2B] px-2.5 py-1 text-[11px] font-medium text-[#C3CBD9]">
                      <Camera className="h-3.5 w-3.5 text-[#2DD4BF]" />
                      Bukti Screenshot Terverifikasi
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg font-bold tracking-tight text-[#F4F2EC] sm:text-xl">
                      Riwayat Pesanan Terkunci &amp; Transparan
                    </h3>
                    <p className="text-sm leading-relaxed text-[#9CA6BA]">
                      Setiap invoice hanya bisa diakses lewat akun Google pemesan—dilengkapi rincian
                      item, status pembayaran Midtrans, dan bukti screenshot penyelesaian dari tim
                      Apiao Boost.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#C3CBD9]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" />
                      Akses khusus pemilik email
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FileCheck2 className="h-4 w-4 text-[#D1A450]" />
                      Arsip bukti permanen
                    </span>
                  </div>
                </div>

                {/* Right Column: Optional Completed Count + CTA */}
                <div className="flex shrink-0 flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#090B10]/85 p-4 sm:w-60 sm:p-5">
                  {stats.totalCompletedOrders >= 5 ? (
                    <div className="space-y-1 border-b border-white/[0.08] pb-3.5">
                      <p className="font-mono text-2xl font-bold tracking-tight text-[#F4F2EC] tabular-nums">
                        {stats.totalCompletedOrders.toLocaleString("id-ID")}+
                      </p>
                      <p className="text-xs text-[#9CA6BA]">
                        Pesanan selesai terverifikasi
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1 border-b border-white/[0.08] pb-3.5">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D1A450]">
                        Siap Mulai?
                      </p>
                      <p className="text-xs leading-relaxed text-[#9CA6BA]">
                        Simulasikan total paket tanpa perlu login dulu.
                      </p>
                    </div>
                  )}

                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#D1A450] px-4 py-2.5 text-xs font-bold text-[#090B10] transition-colors hover:bg-[#efc873] sm:text-sm"
                  >
                    <span>Coba Hitung Harga</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </SpotlightCard>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
