"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionReveal } from "@/components/motion/SectionReveal";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const APIAO_FAQ_ITEMS: FaqItem[] = [
  {
    id: "item-1",
    question: "Apakah saya harus mengetik password akun game di website?",
    answer:
      "Tidak pernah. Form checkout hanya meminta email akun game, server, dan nomor WhatsApp aktif. Koordinasi login atau OTP dilakukan langsung via WhatsApp saat giliran pengerjaan dimulai.",
  },
  {
    id: "item-2",
    question: "Apakah pengerjaan aman dari risiko banned?",
    answer:
      "Setiap pesanan dimainkan 100% manual oleh booster manusia berpengalaman tanpa cheat, skrip, atau makro. Anda juga bisa menitipkan catatan jadwal jam main agar sesi login tidak bentrok.",
  },
  {
    id: "item-3",
    question: "Berapa lama estimasi selesai dan bagaimana cara pantau progres?",
    answer:
      "Maintenance harian selesai di hari yang sama, sedangkan eksplorasi penuh atau End-Game rata-rata 1–2 hari kerja. Progres dan bukti screenshot bisa dicek kapan saja lewat halaman Pesanan Saya atau Lacak Pesanan.",
  },
  {
    id: "item-4",
    question: "Metode pembayaran apa saja yang didukung di Apiao Boost?",
    answer:
      "Pembayaran diproses resmi melalui Midtrans dan mendukung QRIS, E-Wallet (GoPay, ShopeePay, Dana), Virtual Account Bank, hingga transfer bank dengan verifikasi status otomatis.",
  },
  {
    id: "item-5",
    question: "Bagaimana jika saya punya permintaan paket khusus atau pertanyaan lain?",
    answer:
      "Anda bisa langsung berkonsultasi dengan CS WhatsApp Apiao Boost sebelum checkout. Tim kami siap membantu menghitung rekomendasi layanan sesuai kondisi akun dan target Astrite Anda.",
  },
];

function getSupportHref(): { href: string; external: boolean } {
  const raw =
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  if (!raw) return { href: "/lacak-pesanan", external: false };
  const digits = raw.replace(/\D/g, "");
  if (!digits) return { href: "/lacak-pesanan", external: false };
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("8")
      ? `62${digits}`
      : digits;
  const text = encodeURIComponent("Halo Apiao Boost, saya mau tanya seputar layanan joki Wuthering Waves.");
  return { href: `https://wa.me/${normalized}?text=${text}`, external: true };
}

export default function FAQs({ items = APIAO_FAQ_ITEMS }: { items?: FaqItem[] }) {
  const support = getSupportHref();

  const supportLink = support.external ? (
    <a
      href={support.href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#D1A450] font-medium hover:underline"
    >
      tim CS WhatsApp Apiao Boost
    </a>
  ) : (
    <Link href={support.href} className="text-[#D1A450] font-medium hover:underline">
      halaman bantuan Apiao Boost
    </Link>
  );

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="grid gap-8 md:grid-cols-5 md:gap-12">
        <SectionReveal className="md:col-span-2">
          <span className="inline-block text-xs font-semibold uppercase tracking-[0.14em] text-[#D1A450]">
            FAQ
          </span>
          <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance leading-[1.15]">
            Pertanyaan yang sering ditanyakan.
          </h2>
          <p className="mt-4 text-balance text-sm sm:text-base text-[#9CA6BA] leading-relaxed">
            Semua hal penting soal keamanan akun, metode bayar, dan alur pengerjaan di Apiao Boost.
          </p>
          <p className="mt-6 hidden text-sm text-[#9CA6BA] md:block">
            Belum menemukan jawaban yang Anda cari? Hubungi langsung {supportLink} untuk konsultasi cepat.
          </p>
        </SectionReveal>

        <SectionReveal delay={0.05} className="md:col-span-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#11151E]/90 px-5 sm:px-7 py-2">
            <Accordion type="single" collapsible defaultValue={items[0]?.id}>
              {items.map((item) => (
                <AccordionItem
                  key={item.id}
                  value={item.id}
                  className="border-b border-white/[0.08] last:border-b-0"
                >
                  <AccordionTrigger className="cursor-pointer text-sm sm:text-base font-semibold hover:no-underline">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent>
                    <BlurredStagger text={item.answer} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </SectionReveal>

        <p className="text-sm text-[#9CA6BA] md:hidden">
          Belum menemukan jawaban yang Anda cari? Hubungi langsung {supportLink}.
        </p>
      </div>
    </div>
  );
}

export const BlurredStagger = ({
  text = "Apiao Boost — 100% Manual & Aman",
}: {
  text: string;
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className="w-full">
        <p className="text-sm sm:text-[15px] leading-relaxed text-[#C3CBD9] break-words whitespace-normal">
          {text}
        </p>
      </div>
    );
  }

  const words = text.split(" ");

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.022,
      },
    },
  };

  const wordAnimation = {
    hidden: {
      opacity: 0,
      filter: "blur(8px)",
      y: 3,
    },
    show: {
      opacity: 1,
      filter: "blur(0px)",
      y: 0,
    },
  };

  return (
    <div className="w-full">
      <motion.p
        variants={container}
        initial="hidden"
        animate="show"
        className="text-sm sm:text-[15px] leading-relaxed text-[#C3CBD9] break-words whitespace-normal"
      >
        {words.map((word, index) => (
          <motion.span
            key={`${word}-${index}`}
            variants={wordAnimation}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block mr-[0.3em]"
          >
            {word}
          </motion.span>
        ))}
      </motion.p>
    </div>
  );
};
