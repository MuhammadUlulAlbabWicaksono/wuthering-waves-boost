# Prompt Eksekusi — Fase B: Peningkatan Konversi & Recurring Revenue (Sprint Omzet)

> Salin seluruh blok prompt di bawah ini (mulai dari `## Tugas Utama` hingga akhir dokumen) ke sesi agen eksekutor baru di repository `wuthering-waves-boost-new`.  
> Referensi arsitektur lengkap: `plan/PLAN.md`.

---

```markdown
## Tugas Utama — Implementasi Fase B (Apiao Boost)

Kerjakan **Fase B — Peningkatan Konversi & Recurring Revenue (Sprint Omzet)** pada repository **Apiao Boost** (`wuthering-waves-boost-new`) secara menyeluruh, aman untuk produksi, dan bebas error lint/typecheck/build.

### 0. Baca Wajib Sebelum Menulis Kode (Non-Negotiable)

1. Baca **`AGENTS.md`** di root repository dan patuhi seluruh guardrails berikut tanpa pengecualian:
   - **Brand & Bahasa**: Gunakan nama brand tunggal **Apiao Boost** di seluruh UI, metadata SEO, notifikasi, email, dan copy (Bahasa Indonesia).
   - **Next.js 16 `'use server'` Files**: File dengan direktif `'use server'` (`app/actions/*.ts`) **HANYA** boleh mengekspor `async function` dan tipe TypeScript (`export type` / `export interface`). **DILARANG** mengekspor helper sinkron atau konstanta runtime dari file `'use server'` (menggagalkan `next build` Turbopack) — letakkan seluruh helper sinkron & konstanta di `lib/`.
   - **React 19 / ESLint Hooks**: **DILARANG** memanggil `setState` secara sinkron di dalam `useEffect` (`react-hooks/set-state-in-effect`). Gunakan `hooks/useStickyState.ts` (`useSyncExternalStore`) untuk sinkronisasi `localStorage`, dan hanya panggil `setState` dari event handler atau callback asinkron.
   - **Self-Hosted Fonts**: Pertahankan `next/font/local` (`app/fonts/geist-latin.woff2` dan `app/fonts/geist-mono-latin.woff2`) di `app/layout.tsx`; **jangan** kembali ke `next/font/google`.
   - **Case-Sensitivity Aset Publik (Windows -> Linux/Vercel)**: Seluruh aset di `public/image/character/` dan `public/image/boss/` wajib *lowercase kebab-case* cocok dengan `characterImage()` dan `bossImage()`, serta ikon Sonata memakai `elementIcon()` (`lib/data/characters.ts`, `lib/data/bosses.ts`). Jika ada perubahan aset publik di Windows, verifikasi via `git ls-files`.
   - **Single Source of Truth Harga**: Semua rumus harga, paket Maintenance, add-on, dan kalkulasi diskon Promo wajib dipusatkan di `lib/pricing.ts` dan **SELALU** dihitung ulang di sisi server (`app/actions/checkout.ts`). Jangan pernah memercayai nominal harga dari browser.
   - **Prisma 7 & Keamanan Data Pesanan**:
     - CLI config berada di `prisma7.config.ts` dengan output client di `generated/prisma` (jangan edit `generated/prisma` secara manual; selalu jalankan `npx prisma generate`).
     - Saat mengubah `prisma/schema.prisma`, **WAJIB** naikkan versi key global singleton di `lib/prisma.ts` (`prisma_v4` -> `prisma_v5`).
     - **DILARANG** menambahkan `order.deleteMany()` atau `orderItem.deleteMany()` di `prisma/seed.ts` — semua skrip seed wajib idempoten (`upsert`).
   - **NextAuth v4 & Admin Protection**:
     - Semua halaman dan Server Action admin (`/admin/*` dan action mutasi admin) wajib memverifikasi sesi server via `getAdminSession()` / `isAdminEmail()` dari `lib/auth.ts` (`ADMIN_EMAILS`).
     - Pengujian Google OAuth lokal wajib menggunakan origin `http://localhost:3000` (sama persis dengan `NEXTAUTH_URL`).

2. Baca dokumentasi resmi **Next.js 16.3.6** lokal di `node_modules/next/dist/docs/` sebelum menulis atau mengubah kode:
   - `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-server.md`
   - `node_modules/next/dist/docs/01-app/02-guides/server-actions.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/headers.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`
   - `node_modules/next/dist/docs/01-app/01-getting-started/12-images.md`
   - `node_modules/next/dist/docs/01-app/02-guides/data-security.md`

3. Periksa kondisi baseline aktual sebelum mulai:
   - Pastikan file-file berikut dibaca terlebih dahulu: `prisma/schema.prisma`, `lib/prisma.ts`, `lib/pricing.ts`, `lib/auth.ts`, `lib/order-summary.ts`, `lib/discord.ts`, `app/actions/checkout.ts`, `app/actions/orders.ts`, `app/api/payment/webhook/route.ts`, `app/dashboard/DashboardClient.tsx`, `app/dashboard/planner/page.tsx`, `app/invoice/[id]/page.tsx`, `app/admin/orders/page.tsx`, `app/admin/orders/AdminOrdersClient.tsx`, `components/layout/Navbar.tsx`, `app/layout.tsx`, `hooks/useStickyState.ts`.
   - Catatan penting struktur repo: **TIDAK ADA** `app/actions/admin.ts` (mutasi admin ada di `app/actions/orders.ts`), dan folder `context/` saat ini kosong (`context/CartContext.tsx` belum dibuat hingga Fase C).

---

### 1. Fitur 1 — Katalog "Maintenance Akun" (`/dashboard?tab=maintenance`) + Integrasi Vertikal Penuh

Ganti placeholder *Coming Soon* untuk layanan **Maintenance Akun** menjadi katalog interaktif penuh hingga checkout dan invoice:

1. **Single Source of Truth Harga (`lib/pricing.ts`)**:
   - Tambahkan konstanta, tipe, dan fungsi kalkulasi baru di `lib/pricing.ts`:
     - `MAINTENANCE_PACKAGES`: paket berulang dengan ID kanonis `'daily' | 'weekly' | 'monthly'` (`MaintenancePackageId`), nama, durasi, deskripsi, dan harga IDR (Daily Dailies + Waveplate/Energy burn + Podcast/Battle Pass harian, Weekly Boss/Simulation, dll.).
     - `MAINTENANCE_ADDONS`: add-on opsional bertipe `MaintenanceAddonId` (mis. Echo Farming Harian, Weekly Boss / Fantasies of the Thousand Gateways, Event Terbatas, Build Material Run).
     - Tipe `MaintenanceConfig`: `{ packageId: MaintenancePackageId; addonIds: MaintenanceAddonId[]; quantity: number; serverTimeNote?: string }`.
     - Tipe `MaintenancePriceBreakdown`: `{ packageId: MaintenancePackageId; addonIds: MaintenanceAddonId[]; packageBase: number; quantity: number; packageSubtotal: number; addonsTotal: number; total: number }`.
     - Fungsi `sanitizeMaintenanceConfig(input: unknown): MaintenanceConfig | null` — membersihkan input klien yang tidak tepercaya, memvalidasi `packageId` terhadap `MAINTENANCE_PACKAGES`, memfilter & mendeduplikasi `addonIds` terhadap `MAINTENANCE_ADDONS`, melakukan clamp `quantity` (`1..12`), membuang field asing, dan mengembalikan `null` jika input/paket tidak valid.
     - Fungsi `calculateMaintenanceBreakdown(config: MaintenanceConfig): MaintenancePriceBreakdown` (dan wrapper opsional `calculateMaintenancePrice`).

2. **Komponen Katalog (`components/MaintenanceCatalog.tsx`)**:
   - Buat komponen `"use client"` baru `components/MaintenanceCatalog.tsx` mengikuti pola `components/BuildCatalog.tsx`:
     - Gunakan `useStickyState` dari `hooks/useStickyState.ts` (key `joki_maintenance_config_v1`) agar pilihan tersimpan di `localStorage` tanpa `setState` sinkron di dalam `useEffect`.
     - Kirim ringkasan produk `{ name, price, category: "Maintenance", details }` ke parent via callback `onProductChange` (atau kembalikan `null` bila belum ada paket yang dipilih).
     - Gunakan desain dark glassmorphism (`bg-slate-900/85`, `border-slate-700/60`, aksen `cyan`/`blue`/`amber`) yang konsisten dengan `DashboardClient.tsx`.

3. **Aktivasi di Dashboard & Navbar**:
   - **`app/dashboard/DashboardClient.tsx`**:
     - Hapus `const isComingSoon = cat === "Maintenance"` dan badge `Soon` di `CategoryTabs` (baris ~107–124).
     - Ganti `PlaceholderContent` untuk `activeCategory === "Maintenance"` menjadi `<MaintenanceCatalog onProductChange={setMaintenanceProduct} />`.
     - Tambahkan cabang `activeCategory === "Maintenance"` pada `selectedProduct` (`useMemo`) dan pada `handleConfirmPurchase` (mengirim `payload.maintenanceConfig = selectedProduct.details` dan membersihkan key `joki_maintenance_config_v1` via `clearStickyKeys` setelah checkout sukses).
   - **`components/layout/Navbar.tsx`**:
     - Hapus badge `Soon` pada tautan `/dashboard?tab=maintenance` di drawer sidebar (baris ~212–214).

4. **Server Checkout & Integrasi Vertikal Penuh (`MAINTENANCE`)**:
   - **`app/actions/checkout.ts`**:
     - Tambahkan `maintenanceConfig?: unknown` pada `CheckoutPayload`.
     - Pastikan validasi mutual exclusion tetap terjaga antara `hasBuild`, `hasEndgame`, dan `hasMaintenance` (hingga Multi-Service Cart hadir di Fase C): tolak jika >1 layanan non-quest digabung dalam satu payload lama.
     - Validasi & hitung ulang harga di server via `sanitizeMaintenanceConfig` + `calculateMaintenanceBreakdown`. Jika tidak valid atau `total <= 0`, kembalikan `{ success: false, message: '...' }`.
     - Simpan `metadata` JSON: `{ type: 'MAINTENANCE', config, packageLabel, addonLabels, breakdown }`.
   - **Wajib langsung terintegrasi di Fase B pada seluruh tampilan pesanan**:
     - `lib/order-summary.ts`: tambahkan cabang `else if (m.type === 'MAINTENANCE')` pada `extractServiceItemsFromOrder` agar `/lacak-pesanan`, `/pesanan-saya`, dan `/admin/orders` menampilkan paket & add-on Maintenance dengan harga akurat.
     - `lib/discord.ts`: tambahkan cabang `else if (m.type === 'MAINTENANCE')` pada `summarizeServices` agar notifikasi Discord menampilkan detail Maintenance.
     - `app/invoice/[id]/page.tsx`: tambahkan `MaintenanceMetadata` pada `OrderMetadata`, tangani `m.type === 'MAINTENANCE'` pada `parseOrderMetadata`, dan buat komponen `<MaintenanceDetails data={metadata} />`.

---

### 2. Fitur 2 — Sistem Kode Promo / Diskon (`PromoCode`)

Implementasikan sistem kupon promo yang aman dari *race condition* dan kebocoran kuota:

1. **Perubahan Schema Prisma (`prisma/schema.prisma`) & `lib/prisma.ts`**:
   - Tambahkan model `PromoCode`:
     - `id String @id @default(uuid())`
     - `code String @unique` (simpan UPPERCASE)
     - `description String?`
     - `discountType String` (`"PERCENT"` | `"FIXED"`)
     - `discountValue Int` (persentase 1–100 untuk `PERCENT`, nominal IDR untuk `FIXED`)
     - `maxDiscount Int?` (batas maksimal potongan IDR, terutama untuk `PERCENT`)
     - `minOrderAmount Int @default(0)`
     - `maxUses Int?` (`null` = tanpa batas kuota)
     - `usedCount Int @default(0)`
     - `validFrom DateTime @default(now())`
     - `validUntil DateTime?`
     - `isActive Boolean @default(true)`
     - `orders Order[]`
     - `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`
     - Index: `@@index([code, isActive])`
   - Pada model `Order`, tambahkan:
     - `promoCodeId String?`
     - `promoCode PromoCode? @relation(fields: [promoCodeId], references: [id])`
     - `discountAmount Int @default(0)`
     - `userEmail String?` (untuk Fitur 3 di bawah)
     - Index `@@index([promoCodeId])` dan `@@index([userEmail, createdAt])`.
   - **WAJIB**: Naikkan global singleton key di `lib/prisma.ts` dari `prisma_v4` menjadi `prisma_v5`.
   - Jalankan `npx prisma validate`, sinkronkan skema (`npx prisma db push` atau `npx prisma migrate dev`), dan `npx prisma generate`.

2. **Logika Diskon SSOT (`lib/pricing.ts`) & Server Action (`app/actions/promo.ts`)**:
   - Di `lib/pricing.ts`, tambahkan konstanta `MIN_PAYABLE_AMOUNT = 1000` dan helper sinkron `calculatePromoDiscount(subtotal: number, promo: { discountType: string; discountValue: number; maxDiscount?: number | null; minOrderAmount?: number }): number` sehingga pembulatan (`Math.round`), batas `minOrderAmount` / `maxDiscount`, dan floor `>= 1000` IDR konsisten antara preview UI dan server checkout.
   - Buat `app/actions/promo.ts` (`'use server'` — **hanya** `async function` dan `export type`):
     - `validatePromoCodePreview(code: string, subtotal: number)`: validasi read-only untuk UI (normalisasi `trim().toUpperCase()`, cek `isActive`, rentang tanggal `validFrom`–`validUntil`, `minOrderAmount`, `maxUses === null || usedCount < maxUses`). Terapkan rate limit jika `lib/rate-limit.ts` tersedia dari Fase A.
     - CRUD Admin (`upsertPromoCodeAdmin`, `togglePromoCodeAdmin`, `deletePromoCodeAdmin`): **WAJIB** memverifikasi `const admin = await getAdminSession(); if (!admin) return ...` di setiap action!

3. **Integrasi Checkout Atomik, Rollback Midtrans, & Positive Floor (`app/actions/checkout.ts`)**:
   - Tambahkan `promoCode?: string` pada `CheckoutPayload`.
   - Hitung `subtotal` di server terlebih dahulu dari layanan yang dipilih.
   - Jika `promoCode` diberikan, bungkus validasi kupon + pembaruan kuota + pembuatan `Order` dalam **`prisma.$transaction`**:
     - Ambil `PromoCode` berdasarkan `code.trim().toUpperCase()`.
     - Validasi `isActive`, `validFrom <= now`, `validUntil === null || validUntil >= now`, `subtotal >= minOrderAmount`, dan `maxUses === null || usedCount < maxUses`.
     - Lakukan **atomic conditional increment** (mis. `tx.promoCode.updateMany({ where: { id: promo.id, isActive: true, ...(promo.maxUses !== null ? { usedCount: { lt: promo.maxUses } } : {}) }, data: { usedCount: { increment: 1 } } })`) dan pastikan `updated.count === 1` — jika `0`, lempar error kuota habis agar tidak terjadi *race condition*.
     - Hitung `discountAmount = calculatePromoDiscount(subtotal, promo)` dan pastikan **positive payment floor**: `totalAmount = Math.max(1000, subtotal - discountAmount)` (serta sesuaikan `discountAmount = subtotal - totalAmount` atau tolak bila `< 1000`, agar `totalAmount >= 1000` IDR karena Midtrans Snap menolak `gross_amount <= 0`).
     - Simpan `promoCodeId: promo.id` dan `discountAmount` pada `Order`.
   - **Rollback Kuota saat Midtrans Gagal**:
     - Di blok `catch` ketika panggilan Midtrans Snap `fetch` gagal (yang mengubah `Order.status` menjadi `'FAILED'`), jika `appliedPromoId` ada, kurangi kembali `PromoCode.usedCount` secara atomik dengan penjaga `usedCount: { gt: 0 }` (`prisma.promoCode.updateMany({ where: { id: appliedPromoId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } })`) agar transaksi gagal tidak membakar kuota promo pelanggan.
   - **Kebijakan Webhook `EXPIRED` (`app/api/payment/webhook/route.ts`)**:
     - Ketika webhook men-transisikan order `PENDING` menjadi `EXPIRED` dan order tersebut memakai `promoCodeId`, lepaskan kuota secara atomik (transaksi update status + decrement `usedCount` guarded `> 0`) agar kupon yang kedaluwarsa sebelum dibayar tidak hangus permanen.

4. **UI Input Promo & Panel Manajemen Promo Admin**:
   - Tambahkan input kode promo + tombol `"Terapkan"` di `app/dashboard/DashboardClient.tsx` dan `app/dashboard/planner/page.tsx` (tampilkan potongan diskon dan total akhir sebelum konfirmasi, serta teruskan `promoCode` ke `processCheckout`).
   - Tampilkan baris diskon promo pada `app/invoice/[id]/page.tsx` bila `order.discountAmount > 0`.
   - Tambahkan halaman khusus manajemen kupon promo di **`app/admin/promos/page.tsx`** (`/admin/promos`, disertai komponen client dan tautan navigasi dari `/admin/orders`), wajib dijaga `getServerSession(authOptions)` + `isAdminEmail(email)` + `robots: { index: false, follow: false }`.

---

### 3. Fitur 3 — Halaman "Pesanan Saya" (`/pesanan-saya`) & Email Invoice Otomatis

1. **Penautan `Order.userEmail` yang Aman dari Sisi Server (`app/actions/checkout.ts`)**:
   - Di dalam `processCheckout`, baca sesi server:
     ```ts
     const session = await getServerSession(authOptions);
     const userEmail = session?.user?.email?.trim().toLowerCase() ?? null;
     ```
   - Simpan `userEmail` ke `Order.create({ data: { ..., userEmail } })`.
   - **KRITIS**: **JANGAN PERNAH** menerima `userEmail` dari `CheckoutPayload` klien, dan **JANGAN PERNAH** menyamakan `Order.userEmail` dengan `Order.gameEmail`.

2. **Halaman `/pesanan-saya` (`app/pesanan-saya/page.tsx`) — Anti-IDOR & Noindex**:
   - Ekspor `export const dynamic = "force-dynamic";` dan:
     ```ts
     export const metadata: Metadata = {
       title: "Pesanan Saya | Apiao Boost",
       description: "Riwayat pesanan dan progres joki Apiao Boost untuk akun Google Anda.",
       robots: { index: false, follow: false },
     };
     ```
   - Verifikasi `session = await getServerSession(authOptions)`. Jika belum login (`!session?.user?.email`), tampilkan UI login Google (`signIn("google", { callbackUrl: "/pesanan-saya" })`) di komponen client kecil tanpa mengambil data order apa pun.
   - Jika sudah login, query strictly:
     ```ts
     prisma.order.findMany({
       where: { userEmail: session.user.email.trim().toLowerCase() },
       orderBy: { createdAt: "desc" },
       take: 50,
       include: { items: { include: { quest: { select: { name: true, region: true } } } } },
     })
     ```
     (**DILARANG** query memakai `gameEmail` untuk mencegah celah IDOR).
   - Tampilkan kartu riwayat pesanan lengkap dengan status badge, progress bar, ringkasan layanan (`extractServiceItemsFromOrder`), total tagihan, tombol `"Bayar Sekarang"` (jika `PENDING` & ada `paymentUrl`), serta tautan ke `/invoice/[id]` dan `/lacak-pesanan?id=[id]`.
   - Jika `app/robots.ts` sudah ada dari Fase A, pastikan `/pesanan-saya` termasuk dalam daftar `disallow`.

3. **Tautan Navbar (`components/layout/Navbar.tsx`)**:
   - Saat `status === "authenticated" && session?.user`, tampilkan tautan **"Pesanan Saya"** menuju `/pesanan-saya` di Navbar atas (dan di sidebar drawer bila relevan).

4. **Email Invoice Otomatis Non-Blocking (`lib/email.ts` + `app/api/payment/webhook/route.ts`)**:
   - Buat modul `lib/email.ts` menggunakan **Resend** (boleh via `fetch("https://api.resend.com/emails", ...)` dengan `AbortSignal.timeout(5000)` agar tidak wajib menambah dependency berat, atau package `resend` jika diinginkan — pastikan zero type error).
   - Baca `RESEND_API_KEY` dan `EMAIL_FROM` (mis. fallback aman log warning jika belum diset).
   - Ekspor `sendOrderPaidEmail(order)` yang mengirim email HTML invoice berbahasa Indonesia (brand **Apiao Boost**, No Invoice, ringkasan layanan dari `extractServiceItemsFromOrder`, total dibayar, link `/invoice/${order.id}` dan `/lacak-pesanan?id=${order.id}` berbasis `NEXTAUTH_URL`) **hanya** ke `order.userEmail` apabila `order.userEmail` terisi (skip dengan aman tanpa error bila `order.userEmail` bernilai `null`).
   - Bungkus panggilan di `app/api/payment/webhook/route.ts` saat `transitionedToPaid === true` dengan `try/catch` non-blocking (paralel dengan `notifyOrderPaidToDiscord(fullOrder)` via `Promise.allSettled`), sehingga kegagalan pengiriman email **tidak pernah** membatalkan response `200 OK` ke Midtrans.
   - Dokumentasikan variabel lingkungan baru (`RESEND_API_KEY`, `EMAIL_FROM`) di laporan akhir (atau `.env.example` jika sudah ada; jangan bocorkan secret).

---

### 4. Fitur 4 — Floating WhatsApp CS Widget & Indikator Antrean Live

1. **Endpoint Ringan Status Antrean (`app/api/queue/route.ts`)**:
   - Buat Route Handler `GET` di `app/api/queue/route.ts` yang menghitung jumlah pesanan aktif (`await prisma.order.count({ where: { status: { in: ['PAID', 'PROCESSING'] } } })`) dan mengembalikan JSON `{ activeQueueCount }`.
   - Mengambil via API route ini memastikan `app/layout.tsx` tidak memaksa seluruh aplikasi menjadi SSR dinamis saat `next build`.

2. **Komponen `components/WhatsAppWidget.tsx` (`"use client"`)**:
   - Gunakan `usePathname()` dari `next/navigation` untuk mengatur offset vertikal agar **tidak pernah menutupi** sticky checkout bar (`fixed bottom-0 left-0 w-full z-50` di `app/dashboard/DashboardClient.tsx` baris ~555 dan `app/dashboard/planner/page.tsx` baris ~1064):
     - Ketika `pathname.startsWith("/dashboard")` (mencakup `/dashboard` maupun `/dashboard/planner`) -> posisikan **`bottom-24 right-4`** (`z-40` atau `z-50` di atas sticky bar).
     - Pada rute lainnya -> posisikan **`bottom-5 right-4`**.
     - Sembunyikan atau tetap rapi di `/admin/*` (boleh sembunyikan di `/admin/*` agar tidak mengganggu UI admin, atau tampilkan non-intrusif).
   - Ambil `activeQueueCount` secara asinkron via `fetch('/api/queue')` di dalam callback asinkron `useEffect` (bukan `setState` sinkron di top-level `useEffect`!) dan tampilkan badge indikator antrean live (mis. `"Antrean: N aktif"` atau `"Fast Response · N antrean"`).
   - Tautkan tombol ke `https://wa.me/${waNumber}?text=...` menggunakan `process.env.NEXT_PUBLIC_ADMIN_WHATSAPP` (normalisasi digit `62...`, dengan fallback pesan ramah dalam Bahasa Indonesia untuk **Apiao Boost**; jika env belum diset, tampilkan state yang aman atau fallback link tanpa crash).
   - Pasang `<WhatsAppWidget />` di `app/layout.tsx` di dalam `<Providers>`.

---

### 5. Checklist Verifikasi Wajib Sebelum Selesai

Jalankan seluruh perintah berikut di terminal (`c:\Users\Muhammad Ulul\.gemini\antigravity-ide\scratch\wuthering-waves-boost-new`) dan pastikan semuanya lulus tanpa error:

1. `npx prisma validate`
2. `npx prisma generate`
3. `npx prisma db push` (atau `npx prisma migrate dev`) jika database lokal terhubung, dan verifikasi `prisma/seed.ts` tidak pernah menghapus `Order`/`OrderItem`.
4. `npm run lint` — pastikan 0 error (khususnya `react-hooks/set-state-in-effect`).
5. `npx tsc --noEmit` — pastikan 0 TypeScript error.
6. `npm run build` — pastikan Turbopack production build sukses (membuktikan tidak ada export sinkron di file `'use server'` dan `next/font/local` tetap utuh).
7. **Smoke Test Fungsional**:
   - `/dashboard?tab=maintenance`: memilih paket + add-on, tidak ada badge `Soon`, checkout membentuk `Order` dengan `metadata.type === 'MAINTENANCE'` dan ter-render di `/invoice/[id]` & `/lacak-pesanan?id=[id]`.
   - `PromoCode`: buat promo di panel admin, terapkan di checkout -> harga terpotong dengan floor `>= Rp 1.000`, `usedCount` naik atomik; jika Midtrans gagal, `usedCount` rollback.
   - `/pesanan-saya`: tanpa login muncul prompt masuk Google + header `noindex`; setelah login hanya menampilkan order milik `session.user.email` (bukan `gameEmail`).
   - `WhatsAppWidget`: berada di `bottom-24 right-4` pada `/dashboard` & `/dashboard/planner` (tidak menimpa tombol `"Order Sekarang!"`), dan menampilkan angka antrean dari `/api/queue`.
```
