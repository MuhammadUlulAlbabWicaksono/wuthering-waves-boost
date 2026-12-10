"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ClipboardList, DollarSign, Tag, Users } from "lucide-react";

const ADMIN_TABS = [
  { href: "/admin/orders", label: "Pesanan", icon: ClipboardList },
  { href: "/admin/users", label: "Pengguna & Role", icon: Users },
  { href: "/admin/promos", label: "Kode Promo", icon: Tag },
  { href: "/admin/analytics", label: "Analitik Omzet", icon: BarChart3 },
  { href: "/admin/pricing", label: "Editor Harga", icon: DollarSign },
] as const;

export default function AdminNav({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11151E] px-4 py-3">
      <nav aria-label="Navigasi Admin Apiao Boost" className="flex flex-wrap items-center gap-1.5">
        {ADMIN_TABS.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                active
                  ? "bg-[#E5B95C] text-[#090B10]"
                  : "text-[#9CA6BA] hover:bg-[#181E2B] hover:text-[#F4F2EC]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
      <span className="text-[11px] text-slate-400 truncate">Admin: {adminEmail}</span>
    </div>
  );
}
