# Apiao Boost — Master Upgrade & Scale-Up Plan (Fase A, B, C)

> **Dokumen Acuan Arsitektur & Implementasi** untuk repositori `wuthering-waves-boost` (**Apiao Boost**).
> Seluruh path file, model Prisma, simbol ekspor, dan panduan Next.js 16 di dokumen ini telah diverifikasi langsung terhadap codebase aktual dan `node_modules/next/dist/docs/`.

---

## 1. Architecture Baseline & Verified Audit

### 1.1 Tech Stack Aktual
- **Framework**: Next.js `16.3.6` (App Router, Turbopack), React `19.2.8`, TypeScript `5.9.3` (`strict: true`, alias `@/* -> ./*`).
- **Database & ORM**: PostgreSQL (Neon) + Prisma `7.10.0` (`@prisma/adapter-pg`, `pg`), konfigurasi CLI di `prisma7.config.ts`, generated client di `generated/prisma/client`, singleton pool di `lib/prisma.ts` (`globalThis.prisma_v4`).
- **Autentikasi**: `next-auth` `4.24.15` (Google OAuth + custom `state`/`pkceCodeVerifier` cookies di `lib/auth.ts`, `isAdminEmail()`, `getAdminSession()` via `ADMIN_EMAILS`).
- **Pembayaran & Notifikasi**: Midtrans Snap API (`app/actions/checkout.ts`), webhook SHA-512 constant-time (`app/api/payment/webhook/route.ts`), Discord Webhook (`lib/discord.ts`).
- **Styling, State & 3D**: Tailwind CSS v4 (`@tailwindcss/postcss`), `hooks/useStickyState.ts` (`useSyncExternalStore` untuk sinkronisasi `localStorage` sesuai rule React 19), Three.js + `@react-three/fiber` v9 + GSAP + Lenis + Framer Motion.

### 1.2 Inventaris File & Kondisi Aktual (Verified)
- **Server Actions (`app/actions/`)**:
  - `app/actions/checkout.ts` — mengekspor `CheckoutPayload`, `CheckoutResult`, `processCheckout()`. Memvalidasi input, menghitung ulang harga Quest / Build Karakter / End-Game di server via `lib/pricing.ts`, membuat `Order` (`PENDING`), memanggil Midtrans Snap (`10s` timeout), dan menandai `FAILED` bila Midtrans error.
  - `app/actions/orders.ts` — mengekspor `TrackedOrderDTO`, `TrackOrderResult`, `AdminUpdateResult`, `trackOrderById()`, dan `updateOrderStatusAdmin()`. *(Catatan: **tidak ada** file `app/actions/admin.ts`; mutasi status admin berada di `app/actions/orders.ts`.)*
  - `app/actions/side-quests.ts` — mengekspor `QuestWithPrice`, `ChainSeries`, `RegionGroup`, `getSideQuestsGrouped()`.
- **Route Handlers (`app/api/`)**:
  - `app/api/auth/[...nextauth]/route.ts` — NextAuth `GET`/`POST`.
  - `app/api/payment/webhook/route.ts` — `POST`: verifikasi SHA-512 `verifyMidtransSignature`, cek eksistensi order & `gross_amount`, idempotency guard (`PAID | PROCESSING | COMPLETED`), panggil `notifyOrderPaidToDiscord(fullOrder)`.
  - `app/api/side-quests/route.ts` — `GET` JSON katalog side quest.
- **Shared Libraries (`lib/`) & Hooks (`hooks/`)**:
  - `lib/pricing.ts` — Single Source of Truth (SSOT) harga & enumerasi (`ORDER_STATUSES`, `PAYMENT_METHODS`, `SERVERS`, `calculateQuestOrderTotals`, `ASCENSION_RANKS`, `FORTE_SKILLS`, `ECHO_BUILD_PRICE`, `sanitizeBuildConfig`, `calculateBuildBreakdown`, `ENDGAME_MODES`, `ENDGAME_MODE_PRICES`, `HOLOGRAM_BOSS_PRICE`, `calculateEndgameBreakdown`).
  - `lib/order-summary.ts` — `TrackedServiceItem`, `extractServiceItemsFromOrder(metadataRaw, items)` (saat ini mendukung `CHARACTER_BUILD`, `ENDGAME_PLANNER`, dan `items`).
  - `lib/discord.ts` — `DiscordOrderPayload`, `toWhatsAppLink`, `notifyOrderPaidToDiscord`.
  - `lib/auth.ts`, `lib/prisma.ts`, `lib/utils.ts`, `lib/data/characters.ts`, `lib/data/bosses.ts`, `lib/data/sub-regions.ts`.
  - `hooks/useStickyState.ts` — `useStickyState`, `clearStickyKeys`.
  - `context/` — **direktori kosong saat ini** (`context/CartContext.tsx` berstatus deleted di working tree; akan dibuat baru pada Fase C).
- **Halaman & Komponen Utama (`app/`, `components/`)**:
  - `app/layout.tsx` — memakai `next/font/local` (`app/fonts/geist-latin.woff2`, `app/fonts/geist-mono-latin.woff2`), metadata dasar tanpa `metadataBase` / `openGraph` / `twitter`.
  - `app/page.tsx` — saat ini `"use client"` (`LandingPage` dengan `<SmoothScroll>`, `<SceneMount />`, `<BlurText />`, `<CountUp />`, tanpa section testimoni/proof dari DB).
  - `app/dashboard/page.tsx` & `app/dashboard/DashboardClient.tsx` — `SidebarProfile` masih menampilkan angka statis `"1,247"`, `"89"`, `"99.8%"`; `CategoryTabs` & `PlaceholderContent` menampilkan badge `Soon` / `Coming Soon` pada tab `Maintenance`; baris 336 memuat `/image/background/background.png`; baris 555 merender sticky footer `fixed bottom-0 left-0 w-full z-50 bg-blue-700 py-3` dengan tombol `"Order Sekarang!"`.
  - `app/dashboard/planner/page.tsx` — halaman End-Game Planner mandiri; baris 703 **juga** memuat `/image/background/background.png` dan baris 1064 **juga** merender sticky footer `fixed bottom-0 left-0 w-full z-50 bg-blue-700 py-3`.
  - `components/layout/Navbar.tsx` — drawer kategori berisi link `/dashboard?tab=maintenance` dengan badge `Soon` (baris 212–214), dan belum memiliki tautan `"Pesanan Saya"`.
  - `app/invoice/[id]/page.tsx` — halaman invoice (`robots: { index: false, follow: false }`), mem-parse `CHARACTER_BUILD` dan `ENDGAME_PLANNER` via `parseOrderMetadata()`.
  - `app/lacak-pesanan/page.tsx`, `app/admin/orders/page.tsx`, `app/admin/orders/AdminOrdersClient.tsx`, `app/syarat-ketentuan/page.tsx`, `app/kebijakan-privasi/page.tsx`.
- **Aset & Skema (`prisma/`, `public/`)**:
  - `prisma/schema.prisma` — `CategoryType`, `Element`, `QuestCategory`, `Quest` (memiliki `flatPrice` dan `priceOverride`), `Order`, `OrderItem`, `Character`. *(Catatan: saat ini `checkout.ts` dan `components/QuestCatalogUI.tsx` membaca `q.flatPrice`, belum `q.priceOverride ?? q.flatPrice`; loop CSV di `prisma/seed.ts` menimpa `priceOverride` saat re-seed.)*
  - `public/image/background/background.png` — berukuran **3,743,657 bytes (3.74 MB)**.

### 1.3 Guardrails Wajib (`AGENTS.md` & Next.js 16.3.6)
Setiap fase **wajib** mematuhi aturan berikut tanpa pengecualian:
1. **Next.js 16 Docs First**: Baca referensi terkait di `node_modules/next/dist/docs/` sebelum menulis kode (`proxy.ts` menggantikan `middleware.ts`; `error.tsx` memakai `retry: () => void`; `headers()` bersifat `async`).
2. **Brand & Bahasa**: Nama brand tunggal **Apiao Boost** dalam Bahasa Indonesia yang konsisten.
3. **`'use server'` Exports**: File `app/actions/*.ts` **hanya** boleh mengekspor `async function` dan tipe TypeScript (tanpa helper sinkron atau konstanta runtime agar Turbopack `next build` tidak gagal).
4. **React 19 Hooks**: Dilarang memanggil `setState` sinkron di dalam `useEffect` (`react-hooks/set-state-in-effect`). Gunakan `hooks/useStickyState.ts` untuk `localStorage`.
5. **Self-Hosted Fonts**: Pertahankan `next/font/local` (`app/fonts/*.woff2`) di `app/layout.tsx`.
6. **Case-Sensitivity Aset Publik**: Semua aset karakter/boss tetap *lowercase kebab-case* (`characterImage()`, `bossImage()`, `elementIcon()`), verifikasi perubahan file via `git ls-files`.
7. **SSOT Harga**: Semua rumus harga & diskon terpusat di `lib/pricing.ts` dan **selalu** dihitung ulang di server (`app/actions/checkout.ts`).
8. **Prisma 7 & Keamanan Data**: Konfigurasi CLI di `prisma7.config.ts`; jangan edit `generated/prisma` manual; naikkan versi global singleton di `lib/prisma.ts` setiap `prisma/schema.prisma` berubah; **dilarang** `order.deleteMany()` / `orderItem.deleteMany()` di `prisma/seed.ts`.
9. **Admin Security**: Semua halaman `/admin/*` dan admin Server Action wajib memverifikasi `getAdminSession()` / `isAdminEmail()` dari `lib/auth.ts`. Pengujian OAuth lokal memakai `http://localhost:3000`.

### 1.4 Gap Analysis Lintas Fase
| Area | Kondisi Baseline | Target Upgrade | Fase |
|---|---|---|---|
| Proteksi Abuse & Webhook | Tidak ada rate limiting di Server Action / webhook | `lib/rate-limit.ts` (`checkRateLimit`) + webhook SHA-512-first abuse guard | **A** |
| Error & Loading UX | Tidak ada `error.tsx`, `not-found.tsx`, `dashboard/loading.tsx` | Boundary Next.js 16 (`retry()`) + 404 + skeleton dashboard | **A** |
| Performa Aset | `background.png` 3.74 MB di 2 halaman | Konversi ke `background.webp` (<300 KB) di `DashboardClient` & `planner` | **A** |
| SEO & Go-Live | Belum ada `robots.ts`, `sitemap.ts`, `metadataBase`/OG | Metadata lengkap, `robots.ts`, `sitemap.ts`, Go-Live checklist | **A** |
| Recurring Revenue | Tab `Maintenance` hanya *Coming Soon* | Katalog `MaintenanceCatalog.tsx` + pricing SSOT + invoice/Discord support | **B** |
| Promo & Retensi | Belum ada kode promo, histori order user, email invoice | `PromoCode`, `/pesanan-saya` (IDOR-safe), `lib/email.ts` (Resend) | **B** |
| Konversi & CS | Tidak ada floating WA CS & indikator antrean | `components/WhatsAppWidget.tsx` (`bottom-24` offset di dashboard) + live queue | **B** |
| Social Proof | Home client-only tanpa ulasan; sidebar statis `1,247` | `app/page.tsx` Server/Client split, proof & rating `COMPLETED`, stats DB | **C** |
| Multi-Service Cart | 1 transaksi hanya 1 kategori layanan | `context/CartContext.tsx` (`apiao_cart_v1`) + `MULTI_SERVICE_CART` | **C** |
| Skalabilitas Admin | `/admin/orders` polos, tanpa analytics/search/price editor | Search, `/admin/analytics`, `Quest.priceOverride` + `ServicePriceConfig`, `Booster` | **C** |

---

## 2. Fase A — Hardening Production & Go-Live Vercel

### 2.1 Rate Limiting (`lib/rate-limit.ts`, Server Actions & Webhook)
- **Modul Baru `lib/rate-limit.ts`** (sinkron/async utility di `lib/`, bukan di `'use server'`):
  - Mengekspor `RateLimitOptions`, `RateLimitResult`, dan `checkRateLimit(key: string, options: RateLimitOptions): Promise<RateLimitResult>`.
  - Menggunakan sliding-window counter in-memory berbasis `Map` dengan pembersihan TTL berkala (agar tidak terjadi kebocoran memori) sebagai default tanpa dependensi eksternal, dengan *optional adapter* ke Upstash Redis REST API (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) bila env tersedia pada deployment multi-instance Vercel.
  - Mengekspor helper `getClientIpFromHeaders(headerList: Headers): string` (membaca `x-forwarded-for` entri pertama lalu `x-real-ip`, fallback `"unknown"`). Pada Server Actions Next.js 16, gunakan `const h = await headers()` (ref: `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/headers.md`).
- **Penerapan pada Public Server Actions**:
  - `processCheckout` (`app/actions/checkout.ts`): limit `5` request per `60_000` ms per IP (`checkout:${ip}`). Mengembalikan `{ success: false, message: 'Terlalu banyak percobaan checkout. Coba lagi dalam 1 menit.' }` sebelum menyentuh DB / Midtrans.
  - `trackOrderById` (`app/actions/orders.ts`): limit `20` request per `60_000` ms per IP (`track:${ip}`), mencegah brute-force/scraping UUID invoice.
- **Invarian Keamanan Webhook (`app/api/payment/webhook/route.ts`)**:
  - **DILARANG** memblokir secara membabi-buta notifikasi Midtrans yang valid dengan `429 Too Many Requests` pada burst/retry dari IP bersama Midtrans, karena hal itu dapat menjatuhkan callback `settlement`/`capture`.
  - **Strategi Wajib**:
    1. Parse body dengan `try/catch` (tolak payload non-JSON / kosong dengan `400`).
    2. Verifikasi SHA-512 `signature_key` (`verifyMidtransSignature`) **terlebih dahulu** sebelum rate limit ketat diberlakukan.
    3. Terapkan `checkRateLimit('webhook-bad:' + ip, { limit: 15, windowMs: 60_000 })` **khusus pada request malformed, missing fields, atau invalid-signature (`400`)** — hanya request tak bertanda tangan / rusak yang dibatasi dengan `429`.
    4. Catat warning log jika terjadi burst pada endpoint webhook tanpa menolak notifikasi bertanda tangan Midtrans yang valid.

### 2.2 Custom Error, Not-Found, dan Loading Boundaries
Mengacu pada `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/`:
- **`app/error.tsx`** (`'use client'`, ref `error.md`):
  - Next.js 16 menstabilkan prop `retry: () => void` (menggantikan pola lama `reset` agar segmen melakukan *re-fetch* dan *re-render*). Signature wajib:
    ```tsx
    export default function Error({
      error,
      retry,
    }: {
      error: Error & { digest?: string };
      retry: () => void;
    })
    ```
  - Menampilkan UI dark-slate khas Apiao Boost dalam Bahasa Indonesia, mencatat `error.digest` (tanpa membocorkan stack trace sensitif ke user), menyediakan tombol **"Coba Lagi"** (`onClick={() => retry()}`) dan tautan ke `"/"`.
- **`app/not-found.tsx`** (ref `not-found.md`):
  - Halaman 404 kustom Bahasa Indonesia (mis. judul *"Halaman Tidak Ditemukan"*) dengan CTA kembali ke `"/"` dan `"/dashboard"`.
- **`app/dashboard/loading.tsx`** (ref `loading.md`):
  - Server Component ringan berisi skeleton layout 12-kolom (`lg:col-span-3` untuk `SidebarProfile` + `lg:col-span-9` untuk tab & kartu katalog produk) agar transisi ke `/dashboard` terasa instan saat query Prisma berjalan.

### 2.3 Optimasi Aset Berat (`background.png` → `background.webp`)
- Konversi `public/image/background/background.png` (`3,743,657` bytes / 3.74 MB) menjadi `public/image/background/background.webp` dengan target ukuran **< 300 KB** (resolusi maksimal 1920px lebar, kualitas ~75–80, menggunakan `sharp` atau `cwebp`).
- Perbarui **kedua** referensi pada codebase (jangan terlewat salah satunya):
  1. `app/dashboard/DashboardClient.tsx` (baris 336): `url('/image/background/background.webp')`
  2. `app/dashboard/planner/page.tsx` (baris 703): `url('/image/background/background.webp')`
- Hapus `public/image/background/background.png` setelah konversi terverifikasi agar tidak membebani repositori/deployment, dan verifikasi nama file lowercase via `git ls-files`.

### 2.4 SEO, Metadata & Crawl Control
Mengacu pada `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/`:
- **`app/layout.tsx`**:
  - Pertahankan `next/font/local` (`geist-latin.woff2`, `geist-mono-latin.woff2`).
  - Tambahkan `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000')`, `openGraph` (`type: 'website'`, `locale: 'id_ID'`, `siteName: 'Apiao Boost'`, `title`, `description`), `twitter` (`card: 'summary_large_image'`, `title`, `description`), dan `alternates: { canonical: '/' }`.
- **`app/robots.ts`** (`MetadataRoute.Robots`, ref `robots.md`):
  - `allow: ['/', '/dashboard', '/dashboard/planner', '/lacak-pesanan', '/syarat-ketentuan', '/kebijakan-privasi']`
  - `disallow: ['/admin/', '/invoice/', '/pesanan-saya', '/api/']`
  - `sitemap: `${baseUrl}/sitemap.xml``
- **`app/sitemap.ts`** (`MetadataRoute.Sitemap`, ref `sitemap.md`):
  - Menghasilkan daftar URL publik kanonis: `/`, `/dashboard`, `/dashboard/planner`, `/lacak-pesanan`, `/syarat-ketentuan`, `/kebijakan-privasi`.

### 2.5 Vercel Go-Live, Midtrans Production & OAuth Checklist
1. **Environment Variables di Vercel (Production)**:
   - `DATABASE_URL` (Neon pooled PostgreSQL connection string `?sslmode=require`).
   - `NEXTAUTH_URL` (`https://<domain-produksi>`) & `NEXTAUTH_SECRET` (random 32+ byte base64).
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`.
   - `MIDTRANS_SERVER_KEY` (Production), `MIDTRANS_CLIENT_KEY` (Production), `MIDTRANS_IS_PRODUCTION="true"`.
   - `DISCORD_WEBHOOK_URL`, `NEXT_PUBLIC_SITE_URL` (`https://<domain-produksi>`).
   - *(Opsional Fase A)* `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
2. **Google Cloud Console**: Tambahkan Authorized JavaScript Origin `https://<domain-produksi>` dan Authorized Redirect URI `https://<domain-produksi>/api/auth/callback/google`.
3. **Midtrans Production MAP**:
   - Payment Notification URL: `https://<domain-produksi>/api/payment/webhook`
   - Finish / Unfinish / Error Redirect URLs diarahkan ke `https://<domain-produksi>/lacak-pesanan`.
4. **Database & Build Verification**:
   - Jalankan `npx prisma migrate deploy` dan `npx tsx prisma/seed.ts` (idempoten, aman data order).

---

## 3. Fase B — Peningkatan Konversi & Recurring Revenue (Sprint Omzet)

### 3.1 Katalog Layanan `"Maintenance Akun"` (Pengganti Coming Soon)
- **SSOT Pricing di `lib/pricing.ts`**:
  - Tambahkan dan ekspor simbol kanonis berikut:
    - `MAINTENANCE_PACKAGES`: IDs `'daily' | 'weekly' | 'monthly'` (`MaintenancePackageId`), dengan `id`, `name`, `durationDays`, `price`, `description`, `features`.
    - `MAINTENANCE_ADDONS`: add-on opsional bertipe `MaintenanceAddonId` (mis. `weekly-boss`, `echo-farm`, `event-clear`, `tacet-field`) dengan `id`, `name`, `price`.
    - Tipe `MaintenanceConfig` (`{ packageId: MaintenancePackageId; addonIds: MaintenanceAddonId[]; quantity: number; serverTimeNote?: string }`) dan `MaintenancePriceBreakdown` (`{ packageId: MaintenancePackageId; addonIds: MaintenanceAddonId[]; packageBase: number; quantity: number; packageSubtotal: number; addonsTotal: number; total: number }`).
    - Fungsi `sanitizeMaintenanceConfig(input: unknown): MaintenanceConfig | null` (clamp `quantity` `1..12`, validasi `packageId` & `addonIds` dari whitelist konstanta, mengembalikan `null` bila input tidak valid) dan `calculateMaintenanceBreakdown(config: MaintenanceConfig): MaintenancePriceBreakdown`.
- **UI Katalog & Penghapusan Coming Soon**:
  - Buat `components/MaintenanceCatalog.tsx` (`'use client'`): memilih paket + durasi/kuantitas + add-on + rincian harga real-time, memancarkan `{ name, price, config }` via callback ke `DashboardClient.tsx`.
  - `app/dashboard/DashboardClient.tsx`: hapus status `isComingSoon = cat === "Maintenance"` dan badge `Soon` di `CategoryTabs`, ganti `PlaceholderContent` saat `activeCategory === "Maintenance"` dengan `<MaintenanceCatalog />`, serta sambungkan `maintenanceConfig` ke `selectedProduct` & `processCheckout`.
  - `components/layout/Navbar.tsx`: hapus badge `Soon` pada link `/dashboard?tab=maintenance` (baris 212–214).
- **Integrasi Vertikal `MAINTENANCE` (Wajib Selesai di Fase B)**:
  - `app/actions/checkout.ts`: terima `maintenanceConfig?: unknown` pada `CheckoutPayload`, pastikan mutual exclusion sementara sebelum Fase C (`quest / build / endgame / maintenance`), hitung ulang harga via `sanitizeMaintenanceConfig` + `calculateMaintenanceBreakdown`, simpan `metadata: { type: 'MAINTENANCE', package: ..., addons: ..., config, breakdown }`.
  - `lib/order-summary.ts`: tambahkan cabang `else if (m.type === 'MAINTENANCE')` di `extractServiceItemsFromOrder()`.
  - `lib/discord.ts`: tambahkan cabang `else if (m.type === 'MAINTENANCE')` di `summarizeServices()`.
  - `app/invoice/[id]/page.tsx`: perluas `OrderMetadata` dengan `MaintenanceMetadata`, tambahkan parsing di `parseOrderMetadata()`, dan buat komponen `<MaintenanceDetails />` agar halaman invoice merender rincian paket & add-on Maintenance dengan sempurna.

### 3.2 Sistem Kode Promo & Diskon (`PromoCode`)
- **Perubahan `prisma/schema.prisma` (Fase B)**:
  - Tambah model `PromoCode`:
    - `id` (`String @id @default(uuid())`)
    - `code` (`String @unique`, disimpan uppercase trimmed)
    - `description` (`String?`)
    - `discountType` (`String` — `'PERCENT'` atau `'FIXED'`)
    - `discountValue` (`Int`)
    - `maxDiscount` (`Int?` — batas atas potongan untuk tipe `'PERCENT'`)
    - `minOrderAmount` (`Int @default(0)`)
    - `maxUses` (`Int?`)
    - `usedCount` (`Int @default(0)`)
    - `isActive` (`Boolean @default(true)`)
    - `validFrom` (`DateTime @default(now())`)
    - `validUntil` (`DateTime?`)
    - `orders` (`Order[]`)
    - `createdAt`, `updatedAt`
    - Indeks: `@@index([code, isActive])`.
  - Tambah field pada model `Order`:
    - `userEmail` (`String?`)
    - `promoCodeId` (`String?`)
    - `promoCode` (`PromoCode? @relation(fields: [promoCodeId], references: [id])`)
    - `discountAmount` (`Int @default(0)`)
    - Indeks baru: `@@index([userEmail, createdAt])`, `@@index([promoCodeId])`.
  - Naikkan singleton key di `lib/prisma.ts` dari `prisma_v4` menjadi `prisma_v5` (wajib sesuai `AGENTS.md`).
- **Helper Diskon di `lib/pricing.ts`, Action `app/actions/promo.ts` & Halaman `/admin/promos`**:
  - Di `lib/pricing.ts`: helper murni `calculatePromoDiscount(subtotal: number, promo: { discountType: string; discountValue: number; maxDiscount?: number | null; minOrderAmount?: number }): number` beserta konstanta `MIN_PAYABLE_AMOUNT = 1000` (IDR).
  - Buat `app/actions/promo.ts` (`'use server'`):
    - `validatePromoCodePreview(code: string, subtotal: number)` (rate-limited, mengembalikan preview diskon aman tanpa membocorkan kuota internal).
    - Admin CRUD: `upsertPromoCodeAdmin()`, `togglePromoCodeAdmin()`, `deletePromoCodeAdmin()` — semua wajib memanggil `getAdminSession()`.
  - Buat halaman `/admin/promos` (`app/admin/promos/page.tsx`) untuk manajemen kode promo CRUD di Fase B, tertaut dari `/admin/orders` melalui bar navigasi Admin bersama.
- **Invarian Atomik Checkout, Rollback Midtrans & Positive Floor (`app/actions/checkout.ts`)**:
  - Tambahkan `promoCode?: string` pada `CheckoutPayload`.
  - Bungkus validasi promo + increment kuota + pembuatan `Order` di dalam `prisma.$transaction`:
    - Verifikasi `isActive === true`, `validFrom <= now`, `now <= validUntil`, `subtotal >= minOrderAmount`.
    - Lakukan conditional atomic increment: `tx.promoCode.updateMany({ where: { id: promo.id, isActive: true, OR: [{ maxUses: null }, { usedCount: { lt: promo.maxUses } }] }, data: { usedCount: { increment: 1 } } })`. Jika `count === 0`, gagalkan transaksi dengan pesan *"Kuota kode promo sudah habis."*
    - **Positive Payment Floor**: Hitung `finalTotal = Math.max(MIN_PAYABLE_AMOUNT, subtotal - discountAmount)` (minimal Rp 1.000 agar tidak pernah ditolak Midtrans Snap karena `gross_amount <= 0`; dokumentasikan aturan floor pada UI preview).
  - **Rollback Saat Midtrans Gagal**: Pada blok `catch` panggilan Midtrans Snap (ketika `Order.status` diubah ke `'FAILED'`), jika `promoCodeId` terpakai, jalankan decrement atomik aman (`where: { id: promoCodeId, usedCount: { gt: 0 } }`, `data: { usedCount: { decrement: 1 } }`) agar kegagalan gateway tidak membakar kuota promo pelanggan. *(Kebijakan `EXPIRED` di webhook: dapat melepaskan kuota `usedCount` bila `order.promoCodeId` ada dan transisi dari `PENDING -> EXPIRED` terjadi, selama `usedCount > 0`.)*

### 3.3 `"Pesanan Saya"` (`/pesanan-saya`) & Email Invoice Otomatis (`lib/email.ts`)
- **Binding `Order.userEmail` Server-Side**:
  - Di `processCheckout` (`app/actions/checkout.ts`), ambil `const session = await getServerSession(authOptions); const userEmail = session?.user?.email?.toLowerCase() ?? null;` dan simpan ke `Order.userEmail`. **Dilarang** menerima `userEmail` dari `payload` klien.
- **Halaman `app/pesanan-saya/page.tsx`**:
  - Server Component dengan `export const metadata: Metadata = { title: 'Pesanan Saya | Apiao Boost', robots: { index: false, follow: false } }`.
  - **Proteksi IDOR Mutlak**: Ambil `session` dari `getServerSession(authOptions)`. Jika tidak login, tampilkan UI ajakan masuk Google. Jika login, query **hanya** `where: { userEmail: session.user.email.toLowerCase() }` — **dilarang** mencocokkan terhadap `Order.gameEmail` (karena `gameEmail` adalah input bebas form checkout dan rentan IDOR).
  - `components/layout/Navbar.tsx`: tambahkan tautan `"Pesanan Saya"` (`/pesanan-saya`) pada menu user yang sudah login.
- **Email Invoice Otomatis (`lib/email.ts`)**:
  - Gunakan Resend REST API (`fetch('https://api.resend.com/emails', ...)` dengan `RESEND_API_KEY` dan `EMAIL_FROM`, `AbortSignal.timeout(5000)` — tanpa membebani bundle jika belum dikonfigurasi).
  - Ekspor `sendOrderPaidEmail(order)` yang bersifat **non-blocking & fault-tolerant** (wrap `try/catch`, log jika `RESEND_API_KEY` kosong atau gagal kirim, **jangan pernah** menggagalkan `200 OK` pada `/api/payment/webhook`).
  - Dipanggil di `app/api/payment/webhook/route.ts` saat `transitionedToPaid === true`: mengirim ringkasan layanan + tautan `/invoice/${order.id}` **HANYA** ke `order.userEmail` apabila `order.userEmail` terisi (lewati dengan aman jika `null`; **JANGAN** kirim ke `order.gameEmail` untuk mencegah pengiriman ke alamat akun game yang mungkin bukan email kontak pelanggan).

### 3.4 Floating WhatsApp Widget & Live Queue (`components/WhatsAppWidget.tsx`)
- **Data Live Queue (`app/api/queue/route.ts`)**: Hitung jumlah pesanan berstatus `PAID` atau `PROCESSING` dari DB (`prisma.order.count({ where: { status: { in: ['PAID', 'PROCESSING'] } } })`) melalui route handler `GET /api/queue` (`app/api/queue/route.ts`) dengan cache/revalidate singkat `30s`.
- **Komponen `components/WhatsAppWidget.tsx`** (`'use client'`):
  - Menampilkan pill/tombol floating CS WhatsApp + indikator antrean live (`Antrean Aktif: N` atau `Siap Dikerjakan Langsung` bila 0).
  - Nomor WA berasal dari `NEXT_PUBLIC_ADMIN_WHATSAPP` (dengan fallback terpusat yang aman).
  - **Invarian Posisi Layout**: `DashboardClient.tsx` (baris 555) dan `app/dashboard/planner/page.tsx` (baris 1064) memiliki sticky footer `fixed bottom-0 left-0 w-full z-50` dengan tombol `"Order Sekarang!"` di kanan bawah. `WhatsAppWidget` **wajib** memakai `usePathname()` untuk memposisikan diri di `bottom-24 right-4` saat `pathname.startsWith('/dashboard')` (mencakup `/dashboard` maupun `/dashboard/planner`) dan `bottom-5 right-4` pada halaman lainnya, sehingga tidak pernah menutupi CTA checkout.

---

## 4. Fase C — Scale-Up Bisnis Joki Profesional

### 4.1 Proof of Completion, Verified Testimonials & Dynamic Metrics
- **Perubahan `prisma/schema.prisma` (Fase C)**:
  - Tambah field pada model `Order`:
    - `rating` (`Int?` — `1..5`)
    - `reviewText` (`String?`)
    - `proofImageUrl` (`String?`)
    - `completedAt` (`DateTime?`)
    - `assignedBoosterId` (`String?`)
    - `assignedBooster` (`Booster? @relation(fields: [assignedBoosterId], references: [id])`)
    - Indeks: `@@index([status, completedAt])`, `@@index([assignedBoosterId])`.
  - Tambah model `Booster`:
    - `id` (`String @id @default(uuid())`)
    - `name` (`String`)
    - `discordTag` (`String?`)
    - `whatsapp` (`String?`)
    - `specialty` (`String?`)
    - `isActive` (`Boolean @default(true)`)
    - `orders` (`Order[]`)
    - `createdAt`, `updatedAt`.
  - Tambah model `ServicePriceConfig`:
    - `key` (`String @id` — dot-camelCase sesuai ID paket/layanan: `'build.echoBuild'`, `'endgame.ToA'`, `'endgame.Whiwa'`, `'endgame.Matrix'`, `'endgame.Hologram'`, `'endgame.hologramBoss'`, `'maintenance.daily'`, `'maintenance.weekly'`, `'maintenance.monthly'`)
    - `category` (`String` — `'BUILD' | 'ENDGAME' | 'MAINTENANCE'`)
    - `label` (`String`)
    - `price` (`Int`)
    - `updatedAt` (`DateTime @updatedAt`).
  - Naikkan singleton key di `lib/prisma.ts` dari `prisma_v5` menjadi `prisma_v6`.
- **Server Actions Ulasan & Proof (`app/actions/reviews.ts`)**:
  - `submitOrderReview({ orderId, rating, reviewText, reviewToken? })`:
    - Validasi `rating` integer `1..5`, `reviewText` trimmed maks `500` karakter.
    - Wajib memeriksa `order.status === 'COMPLETED'` dan `order.rating === null` (satu kali kirim).
    - **Otorisasi Pemilik**: Pemanggil valid bila `session?.user?.email?.toLowerCase() === order.userEmail` **ATAU** `reviewToken` lolos verifikasi HMAC-SHA256 (`crypto.timingSafeEqual`) yang diturunkan di server dari `order.id + NEXTAUTH_SECRET` (untuk checkout tamu di `/invoice/[id]`).
  - `updateOrderProofAdmin({ orderId, proofImageUrl })`:
    - Wajib memanggil `getAdminSession()`.
    - **Invarian Serverless Vercel**: Filesystem Vercel bersifat *read-only/ephemeral*; **dilarang** menyimpan upload ke `public/uploads/`. Gunakan object storage eksternal (mis. `@vercel/blob` / upload signed URL atau URL `https://` tervalidasi domainnya). Jika dirender via `next/image`, tambahkan hostname terkait ke `images.remotePatterns` di `next.config.ts`.
- **Refactor Landing Page (`app/page.tsx` + `components/LandingClient.tsx`) & Dashboard Sidebar**:
  - Pecah `app/page.tsx` menjadi Server Component (`revalidate = 60` atau dynamic) yang meng-query jumlah `COMPLETED`, rata-rata rating, dan ulasan/proof terbaru dengan **PII Masking Ketat** (hanya kirim nama layanan, server, rating, kutipan ulasan, URL bukti tervalidasi, dan label inisial/anonim; **dilarang keras** mengirim `gameEmail`, `userEmail`, `contactWhatsapp`, atau UUID penuh ke props klien).
  - Pindahkan seluruh UI interaktif (`SmoothScroll`, `SceneMount`, `BlurText`, `CountUp`, section Testimoni & Bukti Pengerjaan baru) ke `components/LandingClient.tsx` (`'use client'`).
  - Perbarui `app/dashboard/page.tsx` dan `SidebarProfile` di `app/dashboard/DashboardClient.tsx` untuk mengganti angka statis `"1,247"`, `"89"`, dan `"99.8%"` dengan metrik agregat asli dari Prisma (dengan tampilan informatif saat data awal masih sedikit).

### 4.2 Multi-Service Cart (`context/CartContext.tsx` & `MULTI_SERVICE_CART`)
- **Konteks Keranjang Baru `context/CartContext.tsx`** (`'use client'`):
  - *(Karena `context/` saat ini kosong, buat file baru `context/CartContext.tsx` dan bungkus di `components/Providers.tsx`.)*
  - Menggunakan `hooks/useStickyState.ts` dengan key `apiao_cart_v1` agar bebas dari error React 19 `react-hooks/set-state-in-effect`.
  - Mendukung `CartItem` dengan `kind`: `'QUEST_BUNDLE' | 'CHARACTER_BUILD' | 'ENDGAME_PLANNER' | 'MAINTENANCE'`:
    1. `'QUEST_BUNDLE'` (`questIds[]`, label ringkasan)
    2. `'CHARACTER_BUILD'` (`BuildConfig`)
    3. `'ENDGAME_PLANNER'` (`EndgameConfig`)
    4. `'MAINTENANCE'` (`MaintenanceConfig`)
  - Mengekspos `items`, `addItem`, `removeItem`, `clearCart`, `itemCount`, `totalEstimated`, `isOpen`, `setIsOpen`.
- **Alur Checkout Multi-Layanan (`app/actions/checkout.ts`)**:
  - Tambahkan dukungan `cartItems?: CartCheckoutItem[]` di `CheckoutPayload` (sambil tetap mempertahankan kompatibilitas mundur payload single-service atau memigrasikan tombol checkout ke keranjang).
  - Di server, iterasi setiap item di `cartItems`, hitung ulang harga masing-masing melalui fungsi SSOT di `lib/pricing.ts` + override DB (`Quest.priceOverride ?? Quest.flatPrice` & `ServicePriceConfig`), jumlahkan `subtotal`, terapkan `PromoCode` **satu kali** atas total keranjang, buat satu `Order` (`metadata: { type: 'MULTI_SERVICE_CART', items: [...] }`) + `OrderItem[]` (untuk seluruh quest), dan buat **1 transaksi Midtrans Snap** (1 biaya admin).
  - Perbarui `lib/order-summary.ts`, `lib/discord.ts`, `lib/email.ts`, dan `app/invoice/[id]/page.tsx` untuk merender tipe `MULTI_SERVICE_CART`.

### 4.3 Upgrade Panel Admin (`/admin/orders`, `/admin/promos`, `/admin/analytics`, `/admin/pricing`)
- **Navigasi Admin Bersama**: Tambahkan shared Admin navigation bar pada seluruh halaman admin yang menautkan `/admin/orders`, `/admin/promos`, `/admin/analytics`, dan `/admin/pricing` (semua halaman admin wajib `getAdminSession()` dan `robots: { index: false, follow: false }`).
- **Upgrade `/admin/orders` (`app/admin/orders/page.tsx` & `AdminOrdersClient.tsx`)**:
  - Pencarian server-side berdasarkan UUID order, `contactWhatsapp`, `gameEmail`, atau `userEmail`.
  - Filter status & paginasi (`take`/`skip`, bukan hardcoded `100` tanpa paginasi).
  - Pada editor tiap order: pilih `assignedBoosterId` (`Booster`), unggah/tempel `proofImageUrl` (`updateOrderProofAdmin` di `app/actions/reviews.ts`), dan saat status diubah ke `COMPLETED` otomatis isi `completedAt = new Date()` di `updateOrderStatusAdmin`.
  - Penugasan & manajemen Booster melalui `assignBoosterAdmin` dan `upsertBoosterAdmin` di `app/actions/orders.ts`.
- **Halaman `/admin/promos` (`app/admin/promos/page.tsx`)**:
  - Sudah diperkenalkan pada Fase B (menggunakan `app/actions/promo.ts`) dan tetap terhubung dalam bar navigasi Admin bersama.
- **Halaman Baru `/admin/analytics` (`app/admin/analytics/page.tsx`)**:
  - Ringkasan omzet harian, bulanan, dan total (`PAID | PROCESSING | COMPLETED`), breakdown omzet per kategori layanan, performa penggunaan `PromoCode`, rasio konversi, serta beban kerja per `Booster`.
- **Halaman Baru `/admin/pricing` (`app/admin/pricing/page.tsx` & `app/actions/pricing-admin.ts`)**:
  - Editor terdedikasi untuk mengubah `Quest.priceOverride` dan `ServicePriceConfig` (`'build.echoBuild'`, `'endgame.ToA'`, `'endgame.hologramBoss'`, `'maintenance.daily'`, `'maintenance.weekly'`, `'maintenance.monthly'`, dll.) dengan proteksi `getAdminSession()`.
- **Invarian Editor Harga & `prisma/seed.ts`**:
  - **Quest**: Editor admin menulis ke `Quest.priceOverride`. Perbarui `app/actions/checkout.ts` dan `components/QuestCatalogUI.tsx` untuk memakai `q.priceOverride ?? q.flatPrice`. Perbarui loop Side/Exploration CSV di `prisma/seed.ts` agar **tidak** menimpa `priceOverride` yang sudah bernilai non-null di DB (kecuali flag eksplisit seperti `FORCE_RESEED_PRICES=true` diset).
  - **Non-Quest (Build / Endgame / Maintenance)**: Editor admin menulis ke tabel `ServicePriceConfig`. Fungsi perhitungan di `lib/pricing.ts` menerima opsional `priceOverrides?: Record<string, number>` yang dimuat server dari `ServicePriceConfig` dengan konstanta hardcoded di `lib/pricing.ts` tetap menjadi typed default & SSOT fallback.

---

## 5. Cross-Phase Invariants & Risk Matrix

| Risiko / Edge Case | Mitigasi Wajib | Fase |
|---|---|---|
| Webhook `429` menjatuhkan retry Midtrans | Verifikasi SHA-512 dulu; rate limit ketat hanya untuk payload malformed/invalid-signature (`400`) | A |
| `error.tsx` tidak re-fetch di Next.js 16 | Gunakan prop `retry: () => void` dan panggil `retry()`, bukan `reset()` | A |
| `background.png` masih terpakai di Planner | Ganti ke `background.webp` di **kedua** file: `DashboardClient.tsx` & `planner/page.tsx` | A |
| Kuota promo terlampaui / hangus saat Snap error | Increment `usedCount` kondisional di `$transaction` + decrement rollback saat Snap error + floor `>= 1000` IDR | B |
| IDOR `/pesanan-saya` via `gameEmail` | Set `Order.userEmail` hanya dari `getServerSession()`, query ketat `where: { userEmail }` | B |
| Widget WA menutupi tombol `"Order Sekarang!"` | `WhatsAppWidget` pakai `usePathname()` untuk offset `bottom-24 right-4` di `/dashboard*` | B |
| Filesystem read-only Vercel untuk upload proof | Gunakan `@vercel/blob` / object storage atau HTTPS URL + `images.remotePatterns` | C |
| Manipulasi rating ulasan oleh anonim | `submitOrderReview` wajib cek `COMPLETED`, `rating === null`, dan sesi `userEmail` atau token HMAC | C |
| `prisma/seed.ts` menimpa harga editan admin | Pertahankan non-null `Quest.priceOverride` saat seed upsert; tetap larang `order.deleteMany()` | C |

---

## 6. Verification & Release Gates (Setiap Akhir Fase)

Setiap fase wajib lulus seluruh gerbang verifikasi berikut sebelum dinyatakan selesai:
1. **Validasi Skema Prisma** *(Fase B & C)*: `npx prisma validate` dan `npx prisma generate` (tanpa mengedit manual `generated/prisma/`).
2. **TypeScript Check**: `npx tsc --noEmit` (zero errors).
3. **ESLint Check**: `npm run lint` (zero errors, termasuk kepatuhan `react-hooks/set-state-in-effect`).
4. **Production Build**: `npm run build` (lolos kompilasi Turbopack Next.js 16.3.6, memastikan `'use server'` hanya mengekspor `async function` + tipe).
5. **Asset & Git Audit**: `git status` & `git ls-files public/` memastikan tidak ada file casing ganda Windows/Linux dan tidak ada aset > 300 KB yang tak dioptimasi.
6. **Runtime Smoke Test**:
   - Uji `http://localhost:3000` untuk Google OAuth login & admin guard `/admin/*`.
   - Uji webhook `/api/payment/webhook` dengan signature valid vs invalid.
   - Verifikasi `robots.txt`, `sitemap.xml`, dan `robots: noindex` pada `/invoice/[id]`, `/pesanan-saya`, `/admin/*`.
