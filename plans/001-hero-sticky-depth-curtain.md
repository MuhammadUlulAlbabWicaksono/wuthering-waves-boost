# 001 — Hero to Problem/Comparison Sticky Depth Curtain Transition

- **Status**: DONE
- **Commit**: `d74e2e1`
- **Severity**: HIGH
- **Category**: Missed opportunities / Physicality & origin / Scroll-linked continuity
- **Estimated scope**: 1 file (`components/LandingClient.tsx`), ~60 lines changed

## Problem

On the Apiao Boost landing page, `#hero` currently ends with a hard flat horizontal divider and jumps directly into `#layanan` (Service Carousel), while `#perbandingan` (Problem vs Solution: Joki Medsos Manual vs Apiao Boost) sits below `#layanan` with no scroll-linked transition:

```tsx
/* components/LandingClient.tsx:143-147 — current */
<section
  id="hero"
  className="relative z-10 w-full min-h-[100svh] flex items-center pt-24 pb-20"
>
...
{/* components/LandingClient.tsx:301-326 — current */}
<ServiceCarouselShowcase
  maintDailyPrice={maintDailyPrice}
  matrixPrice={matrixPrice}
  activePromo={activePromo}
/>

<section
  id="perbandingan"
  className="relative z-10 w-full border-t border-white/[0.08] bg-[#0C1018]/92 py-20 sm:py-24"
>
```

Two issues weaken both narrative conversion and Apple-grade spatial feel:
1. Visitors see the service carousel before seeing *why* Apiao Boost beats manual social-media joki (`#perbandingan`).
2. Crossing from `#hero` into the next section is a flat vertical scroll with a hard 1px `border-t`, lacking physical depth and 1:1 scroll continuity.

## Target

Reorder `#perbandingan` immediately after `#hero`, and connect `#hero` → `#perbandingan` with an **Apple-style Sticky Depth Curtain** (desktop `>= 768px`, non-reduced-motion):

1. **Hero layer (`#hero`)**:
   - Uses `md:sticky md:top-0` inside a wrapper with `overflow-x-clip` (never `overflow-hidden`, which breaks `position: sticky`).
   - Tracks `#perbandingan` entering the viewport via Framer Motion `useScroll({ target: comparisonRef, offset: ["start end", "start start"] })`.
   - Applies 1:1 scroll-linked compositor transforms (`transform` + `opacity` ONLY) to the hero inner wrapper (`motion.div`):
     - `scale`: `[1, 0.96]`
     - `opacity`: `[1, 0.35]`
     - `y`: `[0, -28]` (pixels)
   - Completely interruptible: scrolling back up reverses the recession 1:1 with zero snap or jump.
2. **Rising Problem/Comparison curtain (`#perbandingan`)**:
   - Sits above the receding hero (`relative z-20 rounded-t-3xl bg-[#0C1018] shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.85)]`).
   - Replaces the flat `border-t border-white/[0.08]` with a soft luminous top edge (`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E5B95C]/35 to-transparent`).
   - Its inner `<ComparisonCard />` enters with a critically damped spring (`{ type: "spring", bounce: 0, duration: 0.42 }`) from `{ opacity: 0, y: 20, scale: 0.985 }` to `{ opacity: 1, y: 0, scale: 1 }` once (`viewport={{ once: true, amount: 0.18 }}`).
3. **Mobile (`< 768px`) & `prefers-reduced-motion: reduce`**:
   - Mobile omits `sticky` (`md:sticky`), and scroll-driven `scale`/`y`/`opacity` are disabled when `prefersReducedMotion` is true or on narrow viewports (avoiding sticky height glitches on mobile Safari/Chrome).

## Repo conventions to follow

- Motion library: `framer-motion` (already imported in `components/LandingClient.tsx:6` with `AnimatePresence`, `motion`, `useReducedMotion`).
- Smooth scrolling: `SmoothScroll` (Lenis) wraps the page in `components/LandingClient.tsx:134` — Framer Motion `useScroll` reads native `window.scrollY` which stays synced with Lenis.
- React 19 ESLint rule (`AGENTS.md`): NEVER call `setState` synchronously inside `useEffect`. For responsive desktop detection without violating `react-hooks/set-state-in-effect`, use `useSyncExternalStore` on `window.matchMedia("(min-width: 768px)")` (same pattern as `hooks/useStickyState.ts`).
- Palette tokens (`app/globals.css:10-33`): `#090B10` obsidian, `#0C1018` subtle surface, `#11151E` surface, `#E5B95C` champagne gold, `#2DD4BF` resonance teal.

## Steps

1. In `components/LandingClient.tsx`, import `useRef` and `useSyncExternalStore` from `"react"`, and `useScroll`, `useTransform` from `"framer-motion"`.
2. Add a small, SSR-safe media-query hook inside `components/LandingClient.tsx` using `useSyncExternalStore`:
   ```tsx
   function subscribeDesktop(cb: () => void) {
     const mq = window.matchMedia("(min-width: 768px)");
     mq.addEventListener("change", cb);
     return () => mq.removeEventListener("change", cb);
   }
   function getDesktopSnapshot() {
     return window.matchMedia("(min-width: 768px)").matches;
   }
   function getDesktopServerSnapshot() {
     return false;
   }
   ```
3. Inside `LandingClient`, create `const comparisonRef = useRef<HTMLElement>(null);`, `const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, getDesktopServerSnapshot);`, and `const enableCurtain = isDesktop && !prefersReducedMotion;`.
4. Attach `useScroll` to `comparisonRef`:
   ```tsx
   const { scrollYProgress: curtainProgress } = useScroll({
     target: comparisonRef,
     offset: ["start end", "start start"],
   });
   const heroScale = useTransform(curtainProgress, [0, 1], [1, 0.96]);
   const heroOpacity = useTransform(curtainProgress, [0, 1], [1, 0.35]);
   const heroY = useTransform(curtainProgress, [0, 1], [0, -28]);
   ```
5. Wrap `#hero` and `#perbandingan` in `<div className="relative">` (keeping parent `overflow-x-clip`).
   - On `<section id="hero">`, add `md:sticky md:top-0` and wrap its `.max-w-6xl` inner container with `<motion.div style={enableCurtain ? { scale: heroScale, opacity: heroOpacity, y: heroY } : undefined} className="relative z-10 w-full will-change-transform">`.
6. Move `<section id="perbandingan">` immediately after `</section>` of `#hero` (BEFORE `<ServiceCarouselShowcase />`):
   ```tsx
   <section
     ref={comparisonRef}
     id="perbandingan"
     className="relative z-20 w-full rounded-t-3xl bg-[#0C1018] shadow-[0_-24px_80px_-20px_rgba(0,0,0,0.85)] py-20 sm:py-24"
   >
     <div
       aria-hidden="true"
       className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E5B95C]/35 to-transparent"
     />
     <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
       <div className="max-w-2xl space-y-2.5">
         <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F4F2EC] text-balance">
           Kenapa pilih Apiao Boost dibanding joki medsos manual?
         </h2>
         <p className="text-sm sm:text-base text-[#9CA6BA] leading-relaxed">
           Bandingkan langsung kenyamanan, keamanan akun, dan transparansi transaksi sebelum Anda order.
         </p>
       </div>
       <motion.div
         initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
         whileInView={{ opacity: 1, y: 0, scale: 1 }}
         viewport={{ once: true, amount: 0.18 }}
         transition={{ type: "spring", bounce: 0, duration: 0.42 }}
       >
         <ComparisonCard />
       </motion.div>
     </div>
   </section>
   ```
7. Keep `<ServiceCarouselShowcase />` directly after `#perbandingan`, followed by `#alur` and `#faq`.

## Boundaries

- Do NOT modify `components/three/ResonanceWave.tsx`, `components/ui/card-21.tsx`, `components/landing/ServiceCarouselShowcase.tsx`, or any checkout/pricing logic.
- Do NOT add `overflow-hidden` on any ancestor of `#hero` (use `overflow-x-clip` only, or `md:sticky` breaks).
- Do NOT add new npm dependencies.
- If `components/LandingClient.tsx` has drifted significantly from commit `d74e2e1`, STOP and report before editing.

## Verification

- **Mechanical**:
  ```powershell
  npm test ; npx tsc --noEmit ; npm run lint ; npm run build
  ```
  Expected: `8/8` tests pass, `0` TypeScript errors, `0` ESLint errors/warnings, clean Next.js build of all 20 routes.
- **Feel check**:
  1. Open `http://localhost:3000/` at `1440x900` and scroll slowly down from Hero into `#perbandingan`:
     - Confirm `#hero` stays pinned briefly while smoothly receding (`scale` → `0.96`, `opacity` → `0.35`, `y` → `-28px`) with zero jitter or layout shift.
     - Confirm scrolling back up mid-transition reverses the curtain 1:1 with zero snapping.
     - Confirm `#perbandingan` rises cleanly over Hero with rounded top corners (`rounded-t-3xl`) and a subtle gold top hairline.
  2. Resize to `390x844` (mobile):
     - Confirm Hero is NOT sticky, `0px` horizontal overflow, and smooth native vertical scroll.
  3. Toggle `prefers-reduced-motion: reduce` in DevTools Rendering panel:
     - Confirm Hero does not scale/recede and `#perbandingan` appears without slide/spring motion.
- **Done when**: Mechanical checks pass 100% and all 3 feel checks hold at `1440px` and `390px`.
