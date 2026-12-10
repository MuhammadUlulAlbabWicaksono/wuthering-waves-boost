"use client";

import { Fragment } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";

type HeadingTag = "h1" | "h2" | "h3" | "p" | "div";
type Part = { text: string; className?: string };
type Props = { parts: Part[]; as?: HeadingTag; className?: string };

const MOTION_TAGS = {
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  p: motion.p,
  div: motion.div,
} as const;

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const wordVariants: Variants = {
  hidden: { opacity: 0, filter: "blur(12px)", y: 15 },
  visible: {
    opacity: 1,
    filter: "blur(0px)",
    y: 0,
    transition: { duration: 0.8, ease: "easeOut" },
  },
};

export function BlurText({ parts, as = "h2", className }: Props) {
  const prefersReducedMotion = useReducedMotion();
  const label = parts.map((p) => p.text).join(" ");

  if (prefersReducedMotion) {
    const StaticTag = as;
    return <StaticTag className={className}>{label}</StaticTag>;
  }

  const MotionTag = MOTION_TAGS[as];

  return (
    <MotionTag
      className={className}
      aria-label={label}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-10%" }}
      variants={containerVariants}
    >
      {parts.flatMap((part, pi) =>
        part.text.split(" ").map((word, wi) => (
          <Fragment key={`${pi}-${wi}`}>
            <motion.span
              aria-hidden="true"
              variants={wordVariants}
              className={`inline-block mr-[0.25em] ${part.className ?? ""}`}
            >
              {word}
            </motion.span>
          </Fragment>
        )),
      )}
    </MotionTag>
  );
}
