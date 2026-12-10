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

  // Jangan mengganggu antarmuka operasional admin
  if (isAdminRoute) return null;

  const waDigits = normalizeAdminWa(
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  );
  const message = encodeURIComponent(
    "Halo Admin Apiao Boost! Saya ingin konsultasi / bertanya mengenai layanan joki Wuthering Waves.",
  );
  const href = waDigits ? `https://wa.me/${waDigits}?text=${message}` : "/lacak-pesanan";
  const isExternal = Boolean(waDigits);

  // Offset vertikal: di /dashboard dan /dashboard/planner wajib berada di atas sticky checkout footer (bottom-0)
  const positionClass = isDashboardRoute ? "bottom-24 right-4" : "bottom-5 right-4";

  const queueLabel =
    queueCount === null
      ? "CS Online"
      : queueCount === 0
        ? "Antrean Kosong · Siap Proses"
        : `Antrean: ${queueCount} aktif`;

  return (
    <div className={`fixed ${positionClass} z-40 flex flex-col items-end gap-1.5`}>
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        aria-label="Hubungi CS Apiao Boost melalui WhatsApp"
        className="group flex items-center gap-2.5 rounded-full border border-emerald-400/40 bg-emerald-600/95 hover:bg-emerald-500 text-white shadow-xl shadow-emerald-950/60 backdrop-blur-md px-4 py-2.5 transition-all duration-200 hover:scale-[1.03]"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
        </span>
        <MessageCircle className="h-5 w-5 shrink-0" />
        <span className="flex flex-col text-left leading-tight">
          <span className="text-xs font-bold tracking-wide">Tanya CS WA</span>
          <span className="text-[10px] text-emerald-100 font-medium">{queueLabel}</span>
        </span>
      </a>
    </div>
  );
}
