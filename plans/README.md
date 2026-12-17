# Animation Improvement Plans — Apiao Boost

Generated via `apple-design` + `improve-animations` at commit `d74e2e1`.

| # | Plan | Severity | Dependencies | Status |
| :--- | :--- | :---: | :--- | :---: |
| `001` | [Hero to Problem/Comparison Sticky Depth Curtain Transition](./001-hero-sticky-depth-curtain.md) | **HIGH** | None | `DONE` |
| `002` | [Soft Luminous Section Seams & Critically Damped Reveals](./002-section-soft-seams-and-critically-damped-reveals.md) | **MEDIUM** | `001` | `DONE` |

## Recommended Execution Order
1. **`001`** — Reorders `#perbandingan` directly below `#hero` and adds the Apple-style 1:1 scroll-linked Sticky Depth Curtain (`md:sticky`, `scale 1→0.96`, `opacity 1→0.35`, `y 0→-28px`, auto-disabled on mobile & reduced-motion).
2. **`002`** — Introduces reusable `components/motion/SectionReveal.tsx` (`bounce: 0`, `duration: 0.4`) and replaces hard `border-t` dividers on `#layanan`, `#alur`, and `#faq` with soft edge-faded luminous seams.
