# Prompt Eksekusi Redesign UI/UX — Apiao Boost (Obsidian Resonance · 100% Copyright-Safe)

Bertindaklah sebagai principal design engineer & frontend architect untuk **Apiao Boost** (`wuthering-waves-boost`).
Sebelum mengubah satu baris kode pun, WAJIB baca dan terapkan panduan dari file-file berikut:
1. `AGENTS.md` (guardrail proyek wajib: brand tunggal **Apiao Boost**, bahasa Indonesia, `next/font/local`, React 19 `useStickyState`, `'use server'` rules, tab switching `tabOverride`, tidak menyentuh data order asli di DB).
2. **Impeccable** (`.agents/skills/impeccable/SKILL.md`, `.agents/skills/impeccable/reference/new-work-world.md`, dan `.agents/skills/impeccable/reference/craft-floor.md` — baca `craft-floor.md` tepat sebelum mulai mengedit UI):
   - Terapkan mode **Persuade** untuk `/` (Beranda) dan mode **Operate** untuk `/dashboard`, `/dashboard/planner`, `/invoice/[id]`, `/lacak-pesanan`, `/pesanan-saya`, `/admin/*`, `/booster`.
   - Patuhi seluruh larangan *craft floor*: tanpa *eyebrow kicker* di atas setiap heading, tanpa *gradient text*, tanpa *nested card* / neon glow halo dekoratif, tanpa emoji sebagai ikon, tema browser surface (`::selection`, scrollbar, `:focus-visible`, `tabular-nums`).
3. **Taste Skill** (`.agents/skills/taste-skill/SKILL.md`, `references/layout-v4.md`, `references/copy.md`, `references/motion.md`):
   - Bangun beranda anti-slop setara x.ai / Linear: 1 fokus per layar di hero, tepi konten sejajar, copy Bahasa Indonesia lugas tanpa klise AI, tampilkan fragmen UI kalkulator nyata, hover micro-interaction halus (150–250ms), tanpa carousel/timed tabs yang mengganggu.
4. **UI/UX Pro Max** (`.agents/skills/ui-ux-pro-max/SKILL.md`, `references/pro-rules.md`):
   - Wajib lolos standar aksesibilitas WCAG AA (kontras teks >= 4.5:1), target sentuh >= 44×44px, `prefers-reduced-motion`, zero horizontal overflow di 390px/768px/1024px/1440px, dan zero CLS.
5. **Ponytail** (`.agents/skills/ponytail/SKILL.md` level `full`):
   - Jaga kode tetap ringkas, jangan tambah dependency baru, hapus aset & kode mati secara bersih.

## Dunia Visual Terkunci: **Obsidian Resonance** (100% Original / Zero Official Kuro Games Art)
- **Palet**: Canvas `#090B10`, Surface `#11151E`, Elevated `#181E2B`, Border Hairline `rgba(255,255,255,0.08)`, Text Primary `#F4F2EC`, Text Secondary `#9CA6BA`, Accent Primary Champagne Gold `#E5B95C` (on-gold `#090B10`), Accent Active Resonance Teal `#2DD4BF`.
- **Tipografi**: Pertahankan self-hosted `Geist` & `Geist Mono` (`next/font/local`) dengan hierarki display/body tegas, tracking `-0.02em` hingga `-0.03em`, `text-balance`, dan `tabular-nums` pada seluruh nominal & metrik.
- **Latar**: Ganti `background.webp` dengan `<AtmosphericBackdrop />` (CSS radial obsidian + lengkungan resonansi geometris tipis, 0 KB aset gambar, LCP instan).

## Urutan Eksekusi (4 Tahap)

### Tahap 1 — Fondasi Design System & Pustaka Visual Orisinal
1. Tulis `PRODUCT.md` dan `DESIGN.md` di root repositori untuk mengunci konteks produk & token **Obsidian Resonance**.
2. Perbarui `app/globals.css` (token Tailwind v4 `@theme`, hapus utility neon lama, tambahkan `.obsidian-atmosphere`, scrollbar/selection/focus-visible bertema `#E5B95C`).
3. Perbarui `lib/scene-config.ts` agar warna partikel 3D Three.js menyatu dengan Obsidian/Gold/Teal (`#D97757`, `#2DD4BF`, `#E5B95C`).
4. Buat `components/brand/OriginalVisuals.tsx` berisi komponen 100% orisinal: `AtmosphericBackdrop`, `ElementEmblem`, `ResonatorMonogram`, `BossEmblem`, `GameModeIcon`, dan `AstriteGlyph`.

### Tahap 2 — Penghapusan 102 Aset Resmi WuWa & Disclaimer Non-Afiliasi
1. Hapus seluruh aset visual resmi Kuro Games di `public/image/background/`, `public/image/character/`, `public/image/boss/`, `public/icons/sonata/`, 12 `.webp` game di `public/icons/ui icon/`, serta 5 SVG boilerplate starter Next.js (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`). Pertahankan `public/apiao-boost-logo.svg`.
2. Hapus helper gambar lama (`characterImage`, `bossImage`, `elementIcon`) dari `lib/data/characters.ts` dan `lib/data/bosses.ts` setelah seluruh pemanggil beralih ke `OriginalVisuals.tsx`.
3. Tambahkan disclaimer non-afiliasi Kuro Games yang jelas di `components/layout/Footer.tsx`, `app/syarat-ketentuan/page.tsx`, dan `app/kebijakan-privasi/page.tsx`.
4. Perbarui `AGENTS.md` (ganti guardrail case-sensitivity portrait dengan guardrail **Zero Official Kuro Games Assets**).

### Tahap 3 — Redesign UI/UX Customer-Facing & Penyelarasan Token
1. **Navigasi & Widget**: Polish `components/layout/Navbar.tsx` dan `components/WhatsAppWidget.tsx` ke palet Obsidian Resonance.
2. **Beranda (Persuade Mode)**: Redesign `components/LandingClient.tsx` — hero bersih tanpa eyebrow kicker & tanpa gradient text, CTA Champagne Gold tegas, live pricing showcase fragment, alur kerja 3 langkah lugas, statistik live & testimoni PII-masked.
3. **Katalog & Planner (Operate Mode)**: Redesign `app/dashboard/DashboardClient.tsx`, `components/QuestCatalogUI.tsx`, `components/BuildCatalog.tsx`, `components/MaintenanceCatalog.tsx`, `app/dashboard/planner/PlannerClient.tsx`, `components/CheckoutFormSection.tsx`, `components/CartDrawer.tsx`, dan `components/CheckoutAuthGateModal.tsx` memakai `AtmosphericBackdrop` + `OriginalVisuals` + sticky checkout bar obsidian-gold.
4. **Pasca-Order & Status**: Selaraskan `app/invoice/[id]/page.tsx`, `components/InvoiceRestrictedView.tsx`, `app/lacak-pesanan/page.tsx`, `app/pesanan-saya/page.tsx`, `app/error.tsx`, `app/not-found.tsx`, `app/dashboard/loading.tsx`, serta penyelarasan aksen ringan pada `components/admin/AdminNav.tsx` dan `app/booster/BoosterPortalClient.tsx`.

### Tahap 4 — Verifikasi Teknis, Bebas Hak Cipta & Visual Multi-Viewport
1. Jalankan audit grep untuk memastikan **0 referensi** ke aset resmi WuWa (`/image/character/`, `/image/boss/`, `/icons/sonata/`, `background.webp`) tersisa di codebase.
2. Jalankan `npm test`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build` (semua wajib EXIT 0).
3. Verifikasi visual langsung di browser (desktop `1440px`, laptop `1024px`, tablet `768px`, mobile `390px`) pada `/`, `/dashboard`, `/dashboard/planner`, `/lacak-pesanan`, `/pesanan-saya`: pastikan **0 broken images**, **0 horizontal scroll**, **0 JS console error**, kontras terbaca tajam, dan disclaimer non-afiliasi tampil.
4. Buat/perbarui `walkthrough.md` dengan ringkasan hasil perubahan & bukti verifikasi.
