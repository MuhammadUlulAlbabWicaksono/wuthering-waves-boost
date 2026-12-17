# 002 — Soft Luminous Section Seams & Critically Damped Reveals

- **Status**: DONE
- **Commit**: `d74e2e1`
- **Severity**: MEDIUM
- **Category**: Cohesion & tokens / Materials & depth / Accessibility
- **Estimated scope**: 3 files (`components/motion/SectionReveal.tsx` [NEW], `components/LandingClient.tsx`, `components/landing/ServiceCarouselShowcase.tsx`), ~55 lines changed

## Problem

Below the Hero curtain, sections `#layanan`, `#alur`, and `#faq` are separated by hard full-width 1px dividers (`border-t border-white/[0.08]`), and `#layanan` + `#faq` appear statically while `#alur` has an ad-hoc inline `motion.div` config (`duration: 0.24`, `ease: [0.23, 1, 0.32, 1]`):

```tsx
/* components/landing/ServiceCarouselShowcase.tsx:480-483 — current */
<section
  id="layanan"
  className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10]/94 py-20 sm:py-24 overflow-x-clip"
>

/* components/LandingClient.tsx:327-330 — current */
<section
  id="alur"
  className="relative z-10 w-full border-t border-white/[0.08] bg-[#0C1018]/94 py-20"
>

/* components/LandingClient.tsx:461-464 — current */
<section
  id="faq"
  className="relative z-10 w-full border-t border-white/[0.08] bg-[#090B10]/96 py-20"
>
```

Per Apple Design (§4 *Behavior over animation* & §12 *Scroll edge effects, not hard dividers*), harsh full-bleed horizontal rules create boxy "stacked web blocks", and mixing ad-hoc durations across sections breaks motion cohesion.

## Target

1. **Reusable `SectionReveal` component (`components/motion/SectionReveal.tsx`)**:
   - Standardizes section entrance across the landing page using Apple's critically damped spring (no overshoot):
     - `initial`: `{ opacity: 0, y: 18, scale: 0.985 }`
     - `whileInView`: `{ opacity: 1, y: 0, scale: 1 }`
     - `viewport`: `{ once: true, amount: 0.15 }`
     - `transition`: `{ type: "spring", bounce: 0, duration: 0.4, delay }`
   - Under `useReducedMotion()`: switches to a gentle 200ms opacity-only cross-fade (`initial={{ opacity: 0 }}`, `whileInView={{ opacity: 1 }}`, `transition={{ duration: 0.2, ease: "easeOut" }}`, zero `y`/`scale`).
2. **Soft Luminous Edge Seams**:
   - Replace `border-t border-white/[0.08]` on `#layanan`, `#alur`, and `#faq` with a soft edge-faded hairline:
     ```tsx
     <div
       aria-hidden="true"
       className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
     />
     ```
   - Keep zero additional `sticky` sections below `#perbandingan` so the Hero Sticky Depth Curtain (Plan `001`) remains the single focal scroll moment on the page.

## Repo conventions to follow

- Motion primitives live in `components/motion/` (see existing `components/motion/SmoothScroll.tsx` and `components/motion/CountUp.tsx`).
- All animation components are `"use client"` and import `motion`, `useReducedMotion` from `"framer-motion"`.
- Compositor-only properties (`transform`, `opacity`) — never animate `height`, `margin`, or `border`.

## Steps

1. Create `components/motion/SectionReveal.tsx`:
   ```tsx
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
   ```
2. In `components/landing/ServiceCarouselShowcase.tsx`:
   - Remove `border-t border-white/[0.08]` from `<section id="layanan">` and add the soft top seam `<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent" />`.
   - Wrap the section header block with `<SectionReveal>` (leave the interactive carousel stage unwrapped so drag/auto-step is immediately interactive).
3. In `components/LandingClient.tsx`:
   - Import `SectionReveal` from `@/components/motion/SectionReveal`.
   - Replace `border-t border-white/[0.08]` on `#alur` and `#faq` with the same soft top seam gradient `<div>`.
   - Wrap the `#alur` heading + social proof/trust strip and the `#faq` accordion + closing CTA with `<SectionReveal>` (keeping the 3 workflow step items staggered cleanly by `delay={idx * 0.05}` via `<SectionReveal delay={idx * 0.05}>`).

## Boundaries

- Depends on Plan `001` (`001-hero-sticky-depth-curtain.md`) being applied first so section order (`#hero → #perbandingan → #layanan → #alur → #faq`) is settled.
- Do NOT wrap the `ServiceCarouselShowcase` interactive track in `whileInView` transforms (preserves crisp 1:1 pointer drag and z-index stacking).
- Do NOT change any copy, pricing, or CTA links.
- Do NOT add new dependencies.

## Verification

- **Mechanical**:
  ```powershell
  npm test ; npx tsc --noEmit ; npm run lint ; npm run build
  ```
  Expected: `8/8` tests pass, `0` errors, `0` warnings.
- **Feel check**:
  1. Scroll smoothly from `#perbandingan` through `#layanan`, `#alur`, and `#faq` at `1440x900` and `390x844`:
     - Confirm no harsh full-width gray border lines remain between sections; transitions feel soft and continuous.
     - Confirm each section enters once with zero bounce (`damping 1.0` feel) and settles within ~400ms.
     - Confirm scrolling back up does NOT re-trigger entrance animations (`viewport.once = true`).
  2. In DevTools Rendering panel, enable `prefers-reduced-motion: reduce`:
     - Confirm zero vertical slide (`y`) or `scale` occurs, leaving only a clean 200ms opacity cross-fade.
- **Done when**: Mechanical checks pass 100% and all visual/reduced-motion feel checks are verified.
