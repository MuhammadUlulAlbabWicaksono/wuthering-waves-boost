---
name: apiao-ui-components
description: >-
  Standar desain, adaptasi komponen 21st.dev/shadcn, palet Obsidian Resonance,
  aturan motion (Framer Motion/CSS), dan checklist QA visual khusus proyek Apiao Boost.
  Aktifkan saat menambah, mengadaptasi, atau memoles komponen UI dan section landing page.
---

# Apiao Boost — Panduan Komponen UI & Obsidian Resonance

## 1. Palet & Token Wajib (Obsidian Resonance)
- **Canvas Utama:** `#090B10` (Obsidian)
- **Section Alternatif:** `#0C1018`
- **Card Surface:** `#11151E` · **Elevated:** `#181E2B`
- **Teks Utama:** `#F4F2EC` · **Sekunder:** `#C3CBD9` · **Muted:** `#9CA6BA` · **Subtle:** `#667085`
- **Aksen Utama:** `#E5B95C` (Champagne Gold, hover `#EFC974`)
- **Aksen Status / Keamanan:** `#2DD4BF` (Resonance Teal)
- **Border Hairline:** `border-white/[0.08]` (jangan pakai border terang/abu-abu light mode)

## 2. Aturan Adaptasi Komponen dari 21st.dev / Registry Eksternal
1. **Zero Extra Bloat:** Utamakan primitif ringan di `components/ui/` memakai `framer-motion`, `lucide-react`, dan `cn()` (`lib/utils.ts`) sebelum menambah dependensi npm baru.
2. **Toast:** Gunakan `react-hot-toast` (`import toast from "react-hot-toast"`), jangan `sonner`.
3. **Bahasa & Brand:** Terjemahkan 100% copy ke bahasa Indonesia dengan brand **Apiao Boost** (gaya *Profesional-Santai ala Gamer*, tanpa AI tells).
4. **Aset & Hak Cipta:** Dilarang memuat gambar/aset resmi Kuro Games atau Unsplash generik yang tidak relevan. Gunakan `/apiao-boost-logo.svg`, `/apiao-boost-symbol.svg`, komponen vektor di `components/brand/OriginalVisuals.tsx`, atau ikon `lucide-react`.
5. **Footer & Legal:** Setiap varian footer wajib mempertahankan pernyataan non-afiliasi Kuro Games.

## 3. Aturan Motion & Performa Mobile
- **Pointer Tracking (Spotlight / Magnetic):** Update CSS custom properties (`--spotlight-x`, `--spotlight-y`) langsung pada DOM ref — jangan gunakan `useState` di `onMouseMove`. Aktifkan hanya di pointer presisi (`(hover: hover)`).
- **Sticky Ancestor Rule:** Jangan pasang `overflow-hidden` pada parent dari elemen `position: sticky`; gunakan `overflow-x-clip`.
- **Reduced Motion:** Wajib cek `useReducedMotion()` (Framer Motion) dan `@media (prefers-reduced-motion: reduce)` untuk mematikan transform/blur/marquee berat.
- **React 19:** Jangan panggil `setState` sinkron di dalam `useEffect`; gunakan `useSyncExternalStore` untuk media query/storage.

## 4. Checklist QA Wajib Sebelum Selesai
- `npm test` (lulus semua)
- `npx tsc --noEmit` & `npm run lint` (`0` error)
- `npm run build` (lulus penuh tanpa route sandbox sementara)
- Cek browser desktop (`1440×900`) & mobile (`390×844`): `0` console error, `0` gambar rusak, `0px` horizontal overflow.
