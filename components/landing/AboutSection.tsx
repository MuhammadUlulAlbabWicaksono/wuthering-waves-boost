"use client";

import { useRef, type RefObject } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";

interface AboutSectionProps {
  sectionRef?: RefObject<HTMLElement | null>;
}

export default function AboutSection({ sectionRef: externalRef }: AboutSectionProps) {
  const internalRef = useRef<HTMLElement>(null);
  const sectionRef = externalRef ?? internalRef;
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 90%", "center 52%"],
  });

  const leftX = useTransform(scrollYProgress, [0, 0.72], [-44, 0]);
  const rightX = useTransform(scrollYProgress, [0, 0.72], [44, 0]);
  const filter = useTransform(scrollYProgress, [0, 0.45], ["blur(6px)", "blur(0px)"]);
  const scale = useTransform(scrollYProgress, [0, 0.72], [1.02, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [0.25, 1]);
  const spineScaleY = useTransform(scrollYProgress, [0.05, 0.85], [0, 1]);

  const animateMotion = !prefersReducedMotion;

  return (
    <section
      ref={sectionRef}
      id="tentang"
      className="relative z-20 w-full rounded-t-3xl bg-[#0C1018] shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.85)] py-24 sm:py-32 overflow-hidden"
    >
      {/* Soft top luminous gold seam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D1A450]/35 to-transparent"
      />

      <div className="mx-auto max-w-6xl px-5 sm:px-8 relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Growing center vertical Champagne Gold to Teal spine on desktop */}
        <motion.div
          aria-hidden="true"
          style={
            animateMotion
              ? { scaleY: spineScaleY, transformOrigin: "top" }
              : { scaleY: 1, transformOrigin: "top" }
          }
          className="hidden lg:block pointer-events-none absolute left-1/2 top-4 bottom-4 w-px -translate-x-1/2 bg-gradient-to-b from-[#D1A450]/75 via-[#2DD4BF]/45 to-transparent"
        />

        {/* Kolom Kiri: Profil & Misi Apiao Boost */}
        <motion.div
          style={
            animateMotion
              ? { x: leftX, filter, scale, opacity }
              : undefined
          }
          className="lg:col-span-6 lg:pr-6 space-y-5 will-change-transform"
        >
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D1A450]">
            <Image
              src="/apiao-boost-symbol.svg"
              alt=""
              width={18}
              height={18}
              className="h-4 w-4"
            />
            <span>Tentang Apiao Boost</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] leading-[1.14] text-balance">
            Layanan joki Wuthering Waves berbasis sistem yang transparan dari awal hingga selesai.
          </h2>

          <p className="text-sm sm:text-base text-[#9CA6BA] leading-relaxed">
            Apiao Boost lahir dari sesama pemain Wuthering Waves yang paham betapa berharganya waktu dan keamanan akun Anda. Hitung biaya pasti 24 jam, pantau progres real-time, dan semua dikerjakan 100% manual.
          </p>
        </motion.div>

        {/* Kolom Kanan: Kartu Identitas & 3 Pilar Garansi */}
        <motion.div
          style={
            animateMotion
              ? { x: rightX, filter, scale, opacity }
              : undefined
          }
          className="lg:col-span-6 lg:pl-6 will-change-transform"
        >
          <div className="rounded-2xl border border-[#D1A450]/25 bg-[#11151E] p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/50">
            <div className="flex items-center justify-between gap-3">
              <Image
                src="/apiao-boost-logo.svg"
                alt="Apiao Boost"
                width={165}
                height={32}
                className="h-7 w-auto"
              />
              <span className="rounded-md bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF]">
                100% Manual
              </span>
            </div>

            <div className="space-y-3 border-t border-white/[0.08] pt-4 text-sm text-[#C3CBD9]">
              <p className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0" />
                <span>Tim booster berpengalaman Wuthering Waves tanpa cheat/makro</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-[#D1A450] shrink-0" />
                <span>Zero password tersimpan di web — koordinasi OTP via WA</span>
              </p>
              <p className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#2DD4BF] shrink-0" />
                <span>Invoice privat akun Google + bukti screenshot saat selesai</span>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
