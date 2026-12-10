"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";

function normalizeAdminWa(raw: string | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export default function WhatsAppWidget() {
  const pathname = usePathname();
  const [queueCount, setQueueCount] = useState<number | null>(null);

  const isAdminRoute = pathname.startsWith("/admin") || pathname.startsWith("/booster");
  const isDashboardRoute = pathname.startsWith("/dashboard");

  useEffect(() => {
    if (isAdminRoute) return;
    let cancelled = false;
    fetch("/api/queue")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { activeQueueCount?: number } | null) => {
        if (!cancelled && typeof data?.activeQueueCount === "number") {
          setQueueCount(data.activeQueueCount);
        }
      })
      .catch(() => {
        // Non-blocking: biarkan queueCount tetap null bila jaringan terganggu
      });
    return () => {
      cancelled = true;
    };
  }, [isAdminRoute]);

  if (isAdminRoute) return null;

  const waDigits = normalizeAdminWa(
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  );
  const message = encodeURIComponent(
    "Halo Admin Apiao Boost! Saya ingin konsultasi / bertanya mengenai layanan joki Wuthering Waves.",
  );
  const href = waDigits ? `https://wa.me/${waDigits}?text=${message}` : "/lacak-pesanan";
  const isExternal = Boolean(waDigits);

  const positionClass = isDashboardRoute ? "bottom-20 sm:bottom-24 right-3 sm:right-4" : "bottom-5 right-4";

  const queueLabel =
    queueCount === null
      ? "CS Online"
      : queueCount === 0
        ? "Antrean Kosong · Siap Proses"
        : `Antrean: ${queueCount} aktif`;

  return (
    <div className={`fixed ${positionClass} z-40 flex flex-col items-end`}>
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        aria-label="Hubungi CS Apiao Boost melalui WhatsApp"
        className="group flex items-center justify-center sm:justify-start gap-2.5 rounded-full border border-[#2DD4BF]/35 bg-[#11151E]/95 hover:border-[#2DD4BF]/70 hover:bg-[#181E2B] text-[#F4F2EC] shadow-xl shadow-black/50 backdrop-blur-md h-11 w-11 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5 transition-all duration-200 hover:-translate-y-0.5"
      >
        <span className="relative hidden sm:flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-60" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#2DD4BF]" />
        </span>
        <MessageCircle className="h-5 w-5 sm:h-4 sm:w-4 text-[#2DD4BF] shrink-0" />
        <span className="hidden sm:flex flex-col text-left leading-tight">
          <span className="text-xs font-bold tracking-wide text-[#F4F2EC]">Tanya CS WA</span>
          <span className="text-[10px] text-[#9CA6BA] font-medium tabular-nums">{queueLabel}</span>
        </span>
      </a>
    </div>
  );
}
