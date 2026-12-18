<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Apiao Boost (`wuthering-waves-boost`) Project Guardrails

- **Brand & Bahasa**: Gunakan nama brand tunggal **Apiao Boost** di seluruh UI, metadata SEO, notifikasi, dan halaman legal (bahasa Indonesia).
- **Next.js 16 `'use server'` Files**: File dengan direktif `'use server'` (`app/actions/*.ts`) **HANYA** boleh mengekspor `async function` (dan tipe TypeScript). Jangan pernah mengekspor helper sinkron atau konstanta runtime dari file `'use server'` karena menggagalkan `next build` (Turbopack) — letakkan helper sinkron di `lib/`.
- **React 19 / ESLint Hooks**: Jangan memanggil `setState` secara sinkron di dalam `useEffect` (`react-hooks/set-state-in-effect`). Gunakan `hooks/useStickyState.ts` (berbasis `useSyncExternalStore`) untuk sinkronisasi `localStorage`.
- **Self-Hosted Fonts**: Pertahankan `next/font/local` (`app/fonts/*.woff2`) di `app/layout.tsx`; jangan kembali ke `next/font/google` agar `next build` tidak gagal pada lingkungan jaringan terbatas.
- **Aset 100% Orisinal & Bebas Hak Cipta**: **DILARANG** menyimpan atau memuat aset visual resmi Kuro Games / Wuthering Waves di `public/` (wallpaper, portrait karakter/boss, ikon Sonata/UI game). Gunakan komponen vektor/tipografi orisinal di `components/brand/OriginalVisuals.tsx`, ikon Lucide, serta logo resmi `public/apiao-boost-logo.svg`. Pertahankan pernyataan non-afiliasi Kuro Games di footer & halaman legal.
- **Single Source of Truth Harga**: Semua rumus harga & diskon (Quest/Sub-Region, Build Karakter, End-Game, dan kategori baru) wajib dipusatkan di `lib/pricing.ts` dan selalu dihitung ulang di sisi server (`app/actions/checkout.ts`). Jangan pernah memercayai nominal harga dari browser.
- **Prisma 7 & Keamanan Data Pesanan**:
  - Konfigurasi CLI berada di `prisma7.config.ts` dengan output client di `generated/prisma` (jangan edit `generated/prisma` manual). Saat mengubah `prisma/schema.prisma`, naikkan versi key global singleton di `lib/prisma.ts`.
  - **DILARANG** menambahkan `order.deleteMany()` atau `orderItem.deleteMany()` di `prisma/seed.ts` — semua skrip seed wajib idempoten (`upsert`) agar aman terhadap data transaksi pelanggan.
- **NextAuth v4 & Admin Protection**:
  - Semua halaman dan Server Action admin (`/admin/*`) wajib memverifikasi sesi server via `getAdminSession()` / `isAdminEmail()` dari `lib/auth.ts` (`ADMIN_EMAILS`).
  - Saat menguji Google OAuth secara lokal, selalu gunakan origin `http://localhost:3000` (sama persis dengan `NEXTAUTH_URL`, bukan `127.0.0.1` dan bukan embedded webview) agar cookie `next-auth.state` terkirim saat callback.
  - Seluruh Server Action mutasi admin wajib memvalidasi format UUID dan membungkus operasi `update`/`delete` dengan `try/catch` (mencegah unhandled Prisma `P2025`), serta memanggil `revalidatePath('/pesanan-saya')` saat status pesanan berubah.
- **Tab Switching pada Halaman `force-dynamic`**: Untuk perpindahan tab UI di halaman `force-dynamic` (seperti `DashboardClient.tsx`), gunakan local state optimistic yang diikat ke `searchParams` (`tabOverride`) + `window.history.replaceState(...)` alih-alih `router.replace('?tab=...')` agar tidak memicu round-trip RSC/DB pada tiap klik tab sekaligus tetap patuh aturan React 19 `react-hooks/set-state-in-effect`.
- **Sinkronisasi `ServicePriceConfig`, Keamanan Webhook & Anti-IDOR**:
  - Setiap halaman/komponen kalkulator harga non-Quest (`BuildCatalog`, `MaintenanceCatalog`, `/dashboard/planner`) wajib menerima `priceOverrides` dari Server Component (`getServicePriceOverrides()`) agar selalu sinkron dengan perhitungan server di `app/actions/checkout.ts`.
  - Di `app/api/payment/webhook/route.ts`, verifikasi tanda tangan `SHA-512` (`timingSafeEqual`) wajib dijalankan sebelum rate limiter (`webhook-bad:<ip>`) agar retry sah dari Midtrans tidak pernah terkena HTTP `429`.
  - `/pesanan-saya` wajib hanya men-query `Order.userEmail` (dari sesi Google server-side), tidak pernah `Order.gameEmail` (anti-IDOR), dan `prisma/seed.ts` wajib mempertahankan nilai non-null `Quest.priceOverride` saat re-seed.
- **Adaptasi Komponen UI (`21st.dev` / shadcn) & Obsidian Resonance**: Setiap integrasi komponen eksternal ke `components/ui/` wajib diadaptasi ke tema gelap **Obsidian Resonance** (`#090B10`, `#11151E`, `#181E2B`, `#F4F2EC`, `#9CA6BA`, `#E5B95C`, `#2DD4BF`), memakai notifikasi `react-hot-toast` (bukan `sonner`), menghindari penambahan paket `@radix-ui/*` yang tidak perlu, menghormati `prefers-reduced-motion: reduce`, dan bebas horizontal overflow (`0px`) di mobile `390px`. Lihat skill `apiao-ui-components` untuk panduan & checklist QA lengkap.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
