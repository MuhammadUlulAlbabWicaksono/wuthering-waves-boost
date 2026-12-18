"use client";

import { useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  spotlightColor?: "gold" | "teal";
}

const SPOTLIGHT_RGBA: Record<"gold" | "teal", { surface: string; border: string }> = {
  gold: {
    surface: "rgba(209, 164, 80, 0.12)",
    border: "rgba(242, 215, 164, 0.44)",
  },
  teal: {
    surface: "rgba(45, 212, 191, 0.11)",
    border: "rgba(45, 212, 191, 0.42)",
  },
};

export function SpotlightCard({
  children,
  className,
  spotlightColor = "gold",
  onMouseMove,
  ...props
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const palette = SPOTLIGHT_RGBA[spotlightColor];

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!prefersReducedMotion && cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      cardRef.current.style.setProperty("--spotlight-x", `${event.clientX - rect.left}px`);
      cardRef.current.style.setProperty("--spotlight-y", `${event.clientY - rect.top}px`);
    }
    onMouseMove?.(event);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11151E] transition-colors duration-200 hover:border-white/[0.16]",
        className,
      )}
      {...props}
    >
      {!prefersReducedMotion && (
        <>
          {/* Surface radial spotlight (fine-pointer hover devices only) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 hidden [@media(hover:hover)]:block opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `radial-gradient(420px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), ${palette.surface}, transparent 68%)`,
            }}
          />
          {/* 1px border radial illumination */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 hidden [@media(hover:hover)]:block rounded-[inherit] p-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `radial-gradient(280px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), ${palette.border}, transparent 65%)`,
              WebkitMask:
                "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              WebkitMaskComposite: "xor",
              mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              maskComposite: "exclude",
            }}
          />
        </>
      )}

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export default SpotlightCard;
