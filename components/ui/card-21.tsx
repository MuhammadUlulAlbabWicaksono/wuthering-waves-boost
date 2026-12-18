"use client";

import * as React from "react";
import Image from "next/image";
import { Check, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface DifferenceItem {
  other: string;
  our: string;
}

export const differenceData: DifferenceItem[] = [
  {
    other: "Harga harus tanya admin satu-satu, rawan tidak transparan",
    our: "Kalkulator harga transparan 24 jam + diskon otomatis 10% Full Sub-Region",
  },
  {
    other: "Sering diminta kirim password akun langsung lewat chat",
    our: "Tanpa simpan password di web — koordinasi login/OTP langsung via WA",
  },
  {
    other: "Transfer manual, kirim struk, dan tunggu konfirmasi lama",
    our: "Pembayaran resmi Midtrans (QRIS, E-Wallet, VA) terverifikasi otomatis",
  },
  {
    other: "Progres tidak jelas, harus terus chat tanya perkembangan",
    our: "Pantau progres real-time di Pesanan Saya & Lacak Pesanan",
  },
  {
    other: "Tidak ada invoice tertulis atau riwayat order yang rapi",
    our: "Invoice privat terikat akun Google + bukti screenshot saat selesai",
  },
  {
    other: "Repot hitung manual bila pesan beberapa layanan sekaligus",
    our: "Keranjang multi-layanan: gabung Eksplorasi, Build, Maintenance & End-Game 1× bayar",
  },
];

interface ShineBorderProps {
  borderWidth?: number;
  duration?: number;
  shineColor?: string;
  radius?: string;
  className?: string;
}

export function ShineBorder({
  borderWidth = 2,
  duration = 4,
  shineColor = "#D1A450",
  radius = "1.5rem",
  className,
}: ShineBorderProps) {
  return (
    <>
      <style>{`
        @keyframes rotating-beam {
          0% {
            transform: translate(-50%, -50%) rotate(0deg);
          }
          100% {
            transform: translate(-50%, -50%) rotate(360deg);
          }
        }
        .animate-rotating-beam {
          animation: rotating-beam var(--shine-duration, 4s) linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-rotating-beam {
            animation: none;
            opacity: 0.45;
          }
        }
      `}</style>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden",
          className
        )}
        style={{
          borderRadius: radius,
          padding: `${borderWidth}px`,
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
        }}
      >
        <div
          className="animate-rotating-beam absolute left-1/2 top-1/2 aspect-square w-[220%]"
          style={
            {
              "--shine-duration": `${duration}s`,
              background: `conic-gradient(from 0deg, transparent 0deg, transparent 275deg, ${shineColor} 325deg, #F4F2EC 352deg, transparent 360deg)`,
            } as React.CSSProperties
          }
        />
      </div>
    </>
  );
}

export interface ComparisonCardProps {
  className?: string;
  items?: DifferenceItem[];
  otherTitle?: string;
  ourTitle?: string;
}

export default function ComparisonCard({
  className,
  items = differenceData,
  otherTitle = "Joki Medsos Manual",
  ourTitle = "Apiao Boost",
}: ComparisonCardProps) {
  return (
    <div className={cn("mx-auto w-full max-w-[956px]", className)}>
      <Card className="overflow-hidden !rounded-3xl border-white/[0.08] bg-[#11151E] shadow-[0_24px_80px_-24px_rgba(0,0,0,0.75)]">
        <CardContent className="!p-3 sm:!p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-3">
            {/* Left column — Manual social-media boosting */}
            <div className="flex min-w-0 flex-col px-4 py-6 sm:px-6 sm:py-7">
              <div className="mb-6 flex items-center gap-3">
                <h3 className="text-lg font-semibold tracking-tight text-[#9CA6BA] sm:text-xl">
                  {otherTitle}
                </h3>
              </div>

              <ul className="flex flex-col">
                {items.map((item, idx) => (
                  <li key={idx} className="min-w-0">
                    <div className="flex items-start gap-3 py-3.5">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-400/10 text-red-400/75"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={2.25} />
                      </span>
                      <p className="min-w-0 break-words text-sm leading-relaxed text-[#9CA6BA]">
                        {item.other}
                      </p>
                    </div>
                    {idx < items.length - 1 && (
                      <Separator className="bg-white/[0.06]" />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Right column — Apiao Boost featured card with ShineBorder */}
            <div className="relative min-w-0 overflow-hidden rounded-3xl border border-[#D1A450]/25 bg-[#090B10] px-5 py-6 sm:px-7 sm:py-7">
              <ShineBorder
                borderWidth={2}
                duration={4}
                shineColor="#D1A450"
                radius="1.5rem"
              />

              {/* Subtle Champagne Gold atmospheric ellipse */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#D1A450]/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-[#D1A450]/10 blur-3xl"
              />

              <div className="relative z-10 flex min-w-0 flex-col">
                <div className="mb-6 flex items-center gap-3">
                  <Image
                    src="/apiao-boost-symbol.svg"
                    alt="Apiao Boost"
                    width={28}
                    height={28}
                    className="h-7 w-7 shrink-0"
                  />
                  <h3 className="text-lg font-semibold tracking-tight text-[#F4F2EC] sm:text-xl">
                    {ourTitle}
                  </h3>
                </div>

                <ul className="flex flex-col">
                  {items.map((item, idx) => (
                    <li key={idx} className="min-w-0">
                      <div className="flex items-start gap-3 py-3.5">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/12 text-[#2DD4BF]"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        </span>
                        <p className="min-w-0 break-words text-sm font-medium leading-relaxed text-[#F4F2EC]">
                          {item.our}
                        </p>
                      </div>
                      {idx < items.length - 1 && (
                        <Separator className="bg-white/[0.08]" />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
