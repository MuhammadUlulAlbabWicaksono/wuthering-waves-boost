"use client";

import { Compass, Crown, Layers, Shield, Sparkles, Swords } from "lucide-react";

/**
 * Pustaka visual 100% orisinal milik Apiao Boost (Obsidian Resonance).
 * Menggantikan seluruh aset resmi game (background, portrait karakter/boss, ikon elemen/UI)
 * dengan elemen geometris vektor & monogram tipografi bebas hak cipta.
 */

export const ELEMENT_STYLE: Record<
  string,
  { text: string; bg: string; border: string; ring: string; hex: string }
> = {
  Aero: {
    text: "text-teal-300",
    bg: "bg-teal-500/12",
    border: "border-teal-400/35",
    ring: "ring-teal-400/25",
    hex: "#5EEAD4",
  },
  Electro: {
    text: "text-violet-300",
    bg: "bg-violet-500/12",
    border: "border-violet-400/35",
    ring: "ring-violet-400/25",
    hex: "#C4B5FD",
  },
  Fusion: {
    text: "text-orange-300",
    bg: "bg-orange-500/12",
    border: "border-orange-400/35",
    ring: "ring-orange-400/25",
    hex: "#FDBA74",
  },
  Glacio: {
    text: "text-sky-300",
    bg: "bg-sky-500/12",
    border: "border-sky-400/35",
    ring: "ring-sky-400/25",
    hex: "#7DD3FC",
  },
  Havoc: {
    text: "text-rose-300",
    bg: "bg-rose-500/12",
    border: "border-rose-400/35",
    ring: "ring-rose-400/25",
    hex: "#FDA4AF",
  },
  Spectro: {
    text: "text-[#E5B95C]",
    bg: "bg-[#E5B95C]/12",
    border: "border-[#E5B95C]/40",
    ring: "ring-[#E5B95C]/25",
    hex: "#E5B95C",
  },
};

const DEFAULT_ELEMENT_STYLE = {
  text: "text-slate-300",
  bg: "bg-slate-800",
  border: "border-white/15",
  ring: "ring-white/10",
  hex: "#CBD5E1",
};

export function getElementStyle(element: string) {
  return ELEMENT_STYLE[element] ?? DEFAULT_ELEMENT_STYLE;
}

function toMonogram(name: string): string {
  const cleaned = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (cleaned.length === 0) return "AB";
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return `${cleaned[0][0]}${cleaned[1][0]}`.toUpperCase();
}

/**
 * Latar atmosferik Obsidian Resonance (0 KB gambar eksternal, bebas hak cipta).
 * Memakai pencahayaan radial hangat + lengkungan resonansi geometris tipis.
 */
export function AtmosphericBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="obsidian-atmosphere pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.14]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <circle cx="1180" cy="140" r="360" stroke="#E5B95C" strokeWidth="0.75" strokeOpacity="0.45" />
        <circle cx="1180" cy="140" r="520" stroke="#E5B95C" strokeWidth="0.5" strokeOpacity="0.22" />
        <circle cx="220" cy="780" r="320" stroke="#2DD4BF" strokeWidth="0.75" strokeOpacity="0.35" />
        <path
          d="M-80 620 C 320 480, 760 760, 1520 520"
          stroke="url(#apiao-resonance-arc)"
          strokeWidth="1"
          strokeOpacity="0.4"
        />
        <defs>
          <linearGradient id="apiao-resonance-arc" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0" />
            <stop offset="50%" stopColor="#E5B95C" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

/**
 * 6 emblem vektor geometris orisinal untuk elemen Resonator.
 */
export function ElementEmblem({
  element,
  className = "h-4 w-4",
}: {
  element: string;
  className?: string;
}) {
  const st = getElementStyle(element);

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0 ${st.text}`}
    >
      {element === "Aero" && (
        <>
          <path d="M4 14c3-5 8-8 15-8-1 6-5 11-11 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M7 18c2.5-1.5 6-2 10-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {element === "Electro" && (
        <path d="M13 2L5 13h6l-1 9 9-12h-6l0-8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      )}
      {element === "Fusion" && (
        <path
          d="M12 3c3.5 4 6 7 6 11a6 6 0 11-12 0c0-2.4 1.3-4.6 3-6.5.2 2 1.2 3 2.5 3.3C10.8 8.3 11.2 5.4 12 3z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {element === "Glacio" && (
        <>
          <path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </>
      )}
      {element === "Havoc" && (
        <>
          <polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </>
      )}
      {element === "Spectro" && (
        <>
          <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </>
      )}
      {!ELEMENT_STYLE[element] && (
        <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.8" />
      )}
    </svg>
  );
}

/**
 * Ubin identitas Resonator orisinal (monogram tipografi + bingkai elemen + penanda rarity 5★/4★).
 */
export function ResonatorMonogram({
  name,
  element,
  rarity = 5,
  size = "md",
  className = "",
}: {
  name: string;
  element: string;
  rarity?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const st = getElementStyle(element);
  const initials = toMonogram(name);
  const isFiveStar = rarity === 5;

  const sizeClasses =
    size === "sm"
      ? "h-9 w-9 text-xs rounded-lg"
      : size === "lg"
        ? "h-[72px] w-[72px] text-lg rounded-xl"
        : "h-14 w-14 text-sm rounded-xl";

  return (
    <div
      className={`relative flex shrink-0 select-none flex-col items-center justify-center border ${sizeClasses} ${st.bg} ${
        isFiveStar ? "border-[#E5B95C]/45" : "border-violet-400/40"
      } ${className}`}
    >
      <span className={`font-bold tracking-tight ${st.text}`}>{initials}</span>
      <span
        className={`mt-0.5 text-[9px] font-semibold uppercase tracking-wider ${
          isFiveStar ? "text-[#E5B95C]" : "text-violet-300"
        }`}
      >
        {isFiveStar ? "5★" : "4★"}
      </span>
      <span
        aria-hidden="true"
        className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: st.hex }}
      />
    </div>
  );
}

/**
 * Emblem vektor orisinal untuk target Tactical Hologram Boss.
 */
export function BossEmblem({
  name,
  category,
  size = "md",
}: {
  name: string;
  category?: string;
  size?: "sm" | "md";
}) {
  const initials = toMonogram(name);
  const isCalamity = category?.toLowerCase().includes("calamity");
  const sizeCls = size === "sm" ? "h-10 w-10 text-xs rounded-lg" : "h-14 w-14 text-sm rounded-xl";

  return (
    <div
      className={`relative flex shrink-0 select-none flex-col items-center justify-center border ${sizeCls} ${
        isCalamity
          ? "border-[#E5B95C]/45 bg-[#E5B95C]/10 text-[#E5B95C]"
          : "border-teal-400/35 bg-teal-500/10 text-teal-300"
      }`}
    >
      <span className="font-mono font-bold tracking-tight">{initials}</span>
      <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-widest opacity-80">
        {isCalamity ? "CLM" : "HOLO"}
      </span>
    </div>
  );
}

/**
 * Ikon vektor orisinal untuk mode End-Game (ToA, Whiwa, Matrix, Hologram).
 */
export function GameModeIcon({
  mode,
  className = "h-4 w-4",
}: {
  mode: string;
  className?: string;
}) {
  switch (mode) {
    case "ToA":
      return <Crown className={className} aria-hidden="true" />;
    case "Whiwa":
      return <Compass className={className} aria-hidden="true" />;
    case "Matrix":
      return <Layers className={className} aria-hidden="true" />;
    case "Hologram":
      return <Swords className={className} aria-hidden="true" />;
    default:
      return <Shield className={className} aria-hidden="true" />;
  }
}

/**
 * Ikon orisinal untuk reward Astrite pada daftar quest (pengganti astrite.webp).
 */
export function AstriteGlyph({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return <Sparkles className={`${className} text-[#E5B95C] shrink-0`} aria-hidden="true" />;
}
