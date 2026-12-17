"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function SectionReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 }}
      whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={
        prefersReducedMotion
          ? { duration: 0.2, ease: "easeOut" }
          : { type: "spring", bounce: 0, duration: 0.4, delay }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}
