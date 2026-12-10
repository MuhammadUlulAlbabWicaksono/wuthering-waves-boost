# Prompt Eksekusi — Fase C: Scale-Up Bisnis Joki Profesional

> Salin seluruh blok prompt di bawah ini (mulai dari `## Tugas Utama` hingga akhir dokumen) ke sesi agen eksekutor baru di repository `wuthering-waves-boost-new`.  
> Prasyarat: Fase A dan Fase B disarankan sudah selesai terlebih dahulu (atau periksa kondisi aktual `prisma/schema.prisma`, `lib/prisma.ts`, `lib/pricing.ts`, dan `app/actions/checkout.ts` sebelum mulai). Referensi arsitektur lengkap: `plan/PLAN.md`.

---

```markdown
## Tugas Utama — Implementasi Fase C (Apiao Boost)

Kerjakan **Fase C — Scale-Up Bisnis Joki Profesional** pada repository **Apiao Boost** (`wuthering-waves-boost-new`) mencakup sistem Proof of Completion & Testimoni Terverifikasi, Multi-Service Cart (satu checkout & satu biaya admin Midtrans), serta Upgrade Panel Admin & Analitik.

### 0. Baca Wajib Sebelum Menulis Kode (Non-Negotiable)

1. Baca **`AGENTS.md`** di root repository dan patuhi seluruh guardrails berikut tanpa pengecualian:
   - **Brand & Bahasa**: Gunakan nama brand tunggal **Apiao Boost** di seluruh UI, metadata SEO, notifikasi, dan halaman legal (Bahasa Indonesia).
   - **Next.js 16 `'use server'` Files**: File dengan direktif `'use server'` (`app/actions/*.ts`) **HANYA** boleh mengekspor `async function` dan tipe TypeScript (`export type` / `export interface`). **DILARANG** mengekspor helper sinkron atau konstanta runtime dari file `'use server'` (menggagalkan `next build` Turbopack) — letakkan helper sinkron (seperti generator/verifier HMAC token review atau helper lookup harga) di `lib/`.
   - **React 19 / ESLint Hooks**: **DILARANG** memanggil `setState` secara sinkron di dalam `useEffect` (`react-hooks/set-state-in-effect`). Gunakan `hooks/useStickyState.ts` (`useSyncExternalStore`) untuk sinkronisasi `localStorage` (termasuk pada `context/CartContext.tsx`).
   - **Self-Hosted Fonts**: Pertahankan `next/font/local` (`app/fonts/geist-latin.woff2` dan `app/fonts/geist-mono-latin.woff2`) di `app/layout.tsx`; **jangan** kembali ke `next/font/google`.
   - **Case-Sensitivity Aset Publik (Windows -> Linux/Vercel)**: Seluruh file gambar di `public/image/character/` dan `public/image/boss/` wajib *lowercase kebab-case* cocok dengan `characterImage()` dan `bossImage()`, sedangkan ikon Sonata menggunakan `elementIcon()`. Pada Windows, perubahan kapitalisasi nama file wajib diverifikasi terhadap `git ls-files`.
   - **Single Source of Truth Harga**: Semua rumus harga & diskon (Quest/Sub-Region, Build Karakter, End-Game, Maintenance, Promo, serta fallback `ServicePriceConfig`) wajib dipusatkan di `lib/pricing.ts` dan **SELALU** dihitung ulang di sisi server (`app/actions/checkout.ts`). Jangan pernah memercayai nominal harga dari browser.
   - **Prisma 7 & Keamanan Data Pesanan**:
     - CLI config berada di `prisma7.config.ts` dengan output client di `generated/prisma` (jangan edit `generated/prisma` secara manual; selalu jalankan `npx prisma generate`).
     - Saat mengubah `prisma/schema.prisma`, **WAJIB** naikkan versi key global singleton di `lib/prisma.ts` (`prisma_v5` -> `prisma_v6`).
     - **DILARANG** menambahkan `order.deleteMany()` atau `orderItem.deleteMany()` di `prisma/seed.ts` — semua skrip seed wajib idempoten (`upsert`), dan `prisma/seed.ts` **tidak boleh menimpa** `Quest.priceOverride` yang sudah diisi admin (non-null).
   - **NextAuth v4 & Admin Protection**:
     - Semua halaman dan Server Action admin (`/admin/*`, `/admin/orders`, `/admin/analytics`, price editor, proof/booster assignment) wajib memverifikasi sesi server via `getAdminSession()` / `isAdminEmail()` dari `lib/auth.ts` (`ADMIN_EMAILS`).
     - Pengujian Google OAuth lokal wajib menggunakan origin `http://localhost:3000` (sama persis dengan `NEXTAUTH_URL`).

2. Baca dokumentasi resmi **Next.js 16.3.6** lokal di `node_modules/next/dist/docs/` sebelum menulis atau mengubah kode:
   - `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-server.md`
   - `node_modules/next/dist/docs/01-app/02-guides/server-actions.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/headers.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`
   - `node_modules/next/dist/docs/01-app/01-getting-started/12-images.md`
   - `node_modules/next/dist/docs/01-app/02-guides/data-security.md`

3. Periksa kondisi baseline repository sebelum mulai:
   - Baca: `prisma/schema.prisma`, `prisma/seed.ts`, `lib/prisma.ts`, `lib/pricing.ts`, `lib/auth.ts`, `lib/order-summary.ts`, `lib/discord.ts`, `next.config.ts`, `hooks/useStickyState.ts`, `components/Providers.tsx`, `components/QuestCatalogUI.tsx`, `app/page.tsx`, `app/dashboard/page.tsx`, `app/dashboard/DashboardClient.tsx`, `app/dashboard/planner/page.tsx`, `app/actions/checkout.ts`, `app/actions/orders.ts`, `app/invoice/[id]/page.tsx`, `app/admin/orders/page.tsx`, `app/admin/orders/AdminOrdersClient.tsx`.
   - Catatan penting struktur repo:
     - Folder `context/` saat ini **kosong** (`context/CartContext.tsx` belum ada — buat baru).
     - **TIDAK ADA** `app/actions/admin.ts` — admin status mutation saat ini berada di `app/actions/orders.ts`.
     - `app/page.tsx` saat ini adalah `"use client"` (harus dipecah menjadi Server Component + `components/LandingClient.tsx`).
     - `app/dashboard/DashboardClient.tsx` (`SidebarProfile`, baris ~63–92) masih menampilkan angka statis `"1,247"`, `"89"`, `"99.8%"`.

---

### 1. Pembaruan Skema Prisma Fase C (`prisma/schema.prisma` & `lib/prisma.ts`)

Gabungkan seluruh kebutuhan skema Fase C secara bersih dalam satu migrasi agar `lib/prisma.ts` cukup dinaikkan ke **`prisma_v6`**:

1. **Pada model `Order`**, tambahkan kolom:
   - `rating Int?` (skor 1–5)
   - `reviewText String?`
   - `proofImageUrl String?`
   - `completedAt DateTime?`
   - `assignedBoosterId String?`
   - `assignedBooster Booster? @relation(fields: [assignedBoosterId], references: [id])`
   - Index: `@@index([assignedBoosterId])` dan `@@index([status, completedAt])`.

2. **Model baru `Booster` (kesiapan multi-booster)**:
   - `id String @id @default(uuid())`
   - `name String`
   - `discordTag String?`
   - `whatsapp String?`
   - `specialty String?`
   - `isActive Boolean @default(true)`
   - `orders Order[]`
   - `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`

3. **Model baru `ServicePriceConfig` (override harga non-Quest)**:
   - `key String @id` (contoh: `"build.echoBuild"`, `"build.forte.basic"`, `"build.rank.2"`, `"build.weaponConverterDiscount"`, `"endgame.ToA"`, `"endgame.Whiwa"`, `"endgame.Matrix"`, `"endgame.Hologram"`, `"endgame.hologramBoss"`, `"maintenance.daily"`, `"maintenance.weekly"`, `"maintenance.monthly"`, dst.)
   - `label String`
   - `category String` (`"BUILD"` | `"ENDGAME"` | `"MAINTENANCE"`)
   - `price Int`
   - `updatedAt DateTime @updatedAt`

4. **Update `lib/prisma.ts`**:
   - Naikkan global singleton key dari `prisma_v5` (atau key saat ini) menjadi **`prisma_v6`**.
   - Jalankan `npx prisma validate`, `npx prisma db push` / `npx prisma migrate dev`, dan `npx prisma generate`.

---

### 2. Fitur 1 — Proof of Completion, Testimoni Terverifikasi, & Statistik Real

1. **Penyimpanan Proof Serverless (`next.config.ts`, `app/actions/orders.ts` & `app/actions/reviews.ts`)**:
   - **KRITIS**: Vercel Functions memiliki filesystem *read-only* / *ephemeral*. **DILARANG** menulis file upload ke `public/uploads/`.
   - Gunakan object storage eksternal (mis. `@vercel/blob` via server upload route / signed upload) **atau** URL `https://` tervalidasi (domain storage tepercaya) yang diinput/diunggah oleh admin.
   - Perbarui `next.config.ts` (tetap pertahankan `reactStrictMode: false` untuk stabilitas R3F/Three.js!) dengan `images: { remotePatterns: [...] }` agar `<Image>` di `next/image` dapat merender `proofImageUrl` dengan aman.
   - Di `app/actions/orders.ts` (`'use server'`):
     - Perbarui `updateOrderStatusAdmin`: saat status berubah ke `'COMPLETED'`, set `completedAt: new Date()` jika belum terisi (serta pertahankan `assignBoosterAdmin` dan `upsertBoosterAdmin` di `app/actions/orders.ts`).
   - Di `app/actions/reviews.ts` (`'use server'`):
     - Tempatkan **kedua** Server Action proof & testimoni di `app/actions/reviews.ts`: `submitOrderReview` dan `updateOrderProofAdmin(payload: { orderId: string; proofImageUrl: string | null })`. `updateOrderProofAdmin` wajib memverifikasi `getAdminSession()`, memvalidasi UUID & URL `https://` (tolak `javascript:`, `data:`, atau `http://` non-HTTPS), menyimpan `proofImageUrl`, lalu memanggil `revalidatePath` untuk `/`, `/dashboard`, `/admin/orders`, dan `/invoice/${orderId}`.

2. **Server Action Testimoni & Otorisasi Anti-Pemalsuan (`lib/review-token.ts` + `app/actions/reviews.ts`)**:
   - Buat `lib/review-token.ts` (file non-`'use server'` untuk helper sinkron!) yang membuat & memverifikasi HMAC-SHA256 token berbasis `NEXTAUTH_SECRET` dan `orderId` menggunakan `crypto.timingSafeEqual` (untuk pelanggan guest yang mengakses halaman `/invoice/[id]` milik mereka).
   - Di `app/actions/reviews.ts` (`'use server'` — hanya `async function` dan `export type`):
     - `submitOrderReview(payload: { orderId: string; rating: number; reviewText?: string; reviewToken?: string })`:
       - Wajib validasi UUID `orderId`, `rating` bilangan bulat `1..5`, sanitasi & batasi `reviewText` (maks. `500` karakter).
       - Ambil order dan cek: `order.status === 'COMPLETED'` dan `order.rating === null` (hanya bisa diisi **satu kali**).
       - **Otorisasi wajib**: izinkan hanya jika `(order.userEmail && session?.user?.email?.toLowerCase() === order.userEmail)` **ATAU** `verifyReviewToken(order.id, payload.reviewToken)` valid! Tolak seluruh request tanpa otorisasi yang sah.
       - Simpan `rating` dan `reviewText`, lalu `revalidatePath` untuk `/`, `/dashboard`, `/invoice/${orderId}`, dan `/pesanan-saya`.
   - Tampilkan form ulasan satu-kali pada `app/invoice/[id]/page.tsx` (dan/atau `/pesanan-saya`) ketika `order.status === 'COMPLETED' && order.rating === null` dengan mengirim `reviewToken` yang ditandatangani server pada halaman invoice. Tampilkan pula gambar `proofImageUrl` di `/invoice/[id]` bila tersedia.

3. **Split `app/page.tsx` -> Server Component + `components/LandingClient.tsx` (Strict PII Masking)**:
   - Saat ini `app/page.tsx` adalah `"use client"` (233 baris). Pecah menjadi:
     - **`app/page.tsx` (Server Component)**:
       - Query Prisma untuk agregat `COMPLETED` (`totalCompletedOrders`, `avgRating`, `ratingCount`) serta daftar ulasan/proof terbaru (`where: { status: 'COMPLETED', rating: { not: null } }` atau memiliki `proofImageUrl`).
       - **PII Masking Ketat**: **JANGAN PERNAH** mengirim `gameEmail`, `contactWhatsapp`, `userEmail`, `customerNote`, maupun full UUID `order.id` ke Client Component. Bentuk DTO publik yang aman: `{ idShort, customerMask (mis. "Rover · Server SEA"), serviceSummary, rating, reviewText, proofImageUrl, completedAtIso }`.
     - **`components/LandingClient.tsx` (`"use client"`)**:
       - Pindahkan seluruh UI landing saat ini (`SmoothScroll`, `.scene-fallback`, `SceneMount`, `#hero`, `#efisiensi` `BlurText`, 3-card Bento Grid `CountUp`, `#cta`) ke `components/LandingClient.tsx` agar pengalaman Three.js/R3F/GSAP tetap identik.
       - Tambahkan seksi **"Bukti Penyelesaian & Testimoni Terverifikasi"** yang merender statistik live dan kartu ulasan/proof (menggunakan `next/image` untuk `proofImageUrl`).

4. **Ganti Angka Statis `1,247` di `SidebarProfile` (`app/dashboard/page.tsx` + `app/dashboard/DashboardClient.tsx`)**:
   - Di `app/dashboard/page.tsx`: query statistik real dari Prisma (`totalCompletedOrders`, `completedThisMonth`, `avgRating`, `ratingCount`) bersama query `questCategory` & `character`, lalu kirim sebagai props ke `<DashboardClient />`.
   - Di `app/dashboard/DashboardClient.tsx`: perbarui `SidebarProfile` (baris ~63–92) agar menampilkan metrik live dari database alih-alih angka statis `"1,247"`, `"89"`, dan `"99.8%"` (berikan format fallback yang jujur & rapi saat jumlah ulasan/order masih sedikit).

---

### 3. Fitur 2 — Multi-Service Cart (Satu Checkout & Satu Biaya Admin Midtrans)

1. **Buat `context/CartContext.tsx` (`"use client"`)**:
   - Ingat bahwa `context/` saat ini kosong. Buat `context/CartContext.tsx` menggunakan `hooks/useStickyState.ts` dengan key **`apiao_cart_v1`** (tanpa `setState` sinkron di `useEffect`).
   - Dukung 4 jenis item dalam keranjang (`CartItem`) dengan `kind: 'QUEST_BUNDLE' | 'CHARACTER_BUILD' | 'ENDGAME_PLANNER' | 'MAINTENANCE'` (konsisten dengan label layanan pada `Order.metadata`):
     - `QUEST_BUNDLE`: `{ id, kind: 'QUEST_BUNDLE', label, questIds: string[], estimatedPrice }`
     - `CHARACTER_BUILD`: `{ id, kind: 'CHARACTER_BUILD', label, resonatorName, buildConfig, estimatedPrice }`
     - `ENDGAME_PLANNER`: `{ id, kind: 'ENDGAME_PLANNER', label, mode, endgameConfig, estimatedPrice }`
     - `MAINTENANCE`: `{ id, kind: 'MAINTENANCE', label, maintenanceConfig, estimatedPrice }`
   - Ekspos dari `CartContext`: `items`, `addItem`, `removeItem`, `clearCart`, `itemCount`, `totalEstimated`, `isOpen`, `setIsOpen`.
   - Bungkus children di `components/Providers.tsx` dengan `<CartProvider>` agar keranjang tersinkron antara `/dashboard` dan `/dashboard/planner`.

2. **Integrasi UI Keranjang di `DashboardClient.tsx` & `app/dashboard/planner/page.tsx`**:
   - Pada `DashboardClient.tsx` (Eksplorasi Map, Quest, Maintenance, Build Karakter) dan `app/dashboard/planner/page.tsx` (End-Game):
     - Tambahkan tombol **"Tambah ke Keranjang"** selain alur checkout langsung, serta laci/modal **"Keranjang Layanan"** (badge jumlah item di sticky bar atau header katalog) yang memungkinkan pelanggan menggabungkan Quest + Build + End-Game + Maintenance, memasukkan `promoCode`, lalu menekan **"Checkout Keranjang"** menuju satu transaksi Midtrans Snap.
     - Setelah checkout keranjang sukses, panggil `clearCart()` dan bersihkan sticky keys pilihan sementara via `clearStickyKeys`.

3. **Server-Side Checkout Multi-Layanan (`app/actions/checkout.ts`) & Tampilan Order**:
   - Perluas `CheckoutPayload` di `app/actions/checkout.ts` untuk menerima `cartItems?: unknown[]` (selain payload single-service demi kompatibilitas mundur).
   - Validasi setiap item di `cartItems` pada server (terapkan batas wajar, mis. maks. 20 item keranjang & total `questIds <= 500`):
     - Gabungkan seluruh `questIds` unik lalu hitung via `calculateQuestOrderTotals` (memakai harga efektif `q.priceOverride ?? q.flatPrice`).
     - Hitung setiap item `CHARACTER_BUILD`, `ENDGAME_PLANNER`, dan `MAINTENANCE` menggunakan fungsi sanitize & breakdown di `lib/pricing.ts` ditambah override aktif dari `ServicePriceConfig` (lihat Fitur 3).
   - Simpan semua `OrderItem` untuk quest dan simpan `metadata`:
     ```ts
     {
       type: 'MULTI_SERVICE_CART',
       items: [ ... ], // array rincian Build / Endgame / Maintenance yang telah divalidasi server
       questSubtotal,
       promo: ...
     }
     ```
   - Terapkan validasi `PromoCode` atomik di `$transaction` + positive floor `>= 1000` IDR + rollback `usedCount` saat Midtrans gagal, dan buat **satu** transaksi Midtrans Snap untuk `totalAmount` gabungan (satu biaya admin).
   - **Wajib perbarui seluruh konsumen `Order.metadata`**:
     - `lib/order-summary.ts`: tambahkan cabang `m.type === 'MULTI_SERVICE_CART'` di `extractServiceItemsFromOrder`.
     - `lib/discord.ts`: tambahkan cabang `m.type === 'MULTI_SERVICE_CART'` di `summarizeServices`.
     - `app/invoice/[id]/page.tsx`: tambahkan parsing dan rendering untuk `MULTI_SERVICE_CART` sehingga setiap komponen layanan (Quest, Build, End-Game, Maintenance) tampil terstruktur di halaman invoice.

---

### 4. Fitur 3 — Upgrade Admin Dashboard, Analitik, Editor Harga & Kesiapan Multi-Booster

1. **Upgrade `/admin/orders` (`app/admin/orders/page.tsx`, `AdminOrdersClient.tsx`, `app/actions/orders.ts`)**:
   - Pertahankan proteksi ketat `getServerSession(authOptions)` + `isAdminEmail(email)` + `robots: { index: false, follow: false }`.
   - Tambahkan **pencarian server-side** (`searchParams` `?q=...&status=...&page=...`) yang memfilter berdasarkan UUID `id`, `contactWhatsapp`, `gameEmail`, atau `userEmail`, plus **pagination** (`take: 25`, `skip`, total count — menggantikan `take: 100` statis).
   - Pada `OrderCardEditor` di `AdminOrdersClient.tsx`:
     - Tambahkan input/upload **Proof of Completion (`proofImageUrl`)** (mendukung upload `@vercel/blob` atau input URL `https://` tervalidasi via `updateOrderProofAdmin` dari `app/actions/reviews.ts`).
     - Tambahkan dropdown **Assign Booster (`assignedBoosterId`)** dari daftar `Booster` aktif + panel CRUD `Booster` via Server Actions `assignBoosterAdmin` dan `upsertBoosterAdmin` di `app/actions/orders.ts` (terjaga `getAdminSession()`).
   - Sertakan **navigasi admin bersama (shared Admin nav links)** lintas rute `/admin/orders`, `/admin/promos` (dari Fase B), `/admin/analytics`, dan `/admin/pricing`.

2. **Halaman Analitik Revenue (`/admin/analytics` — `app/admin/analytics/page.tsx`)**:
   - Halaman Server Component yang wajib dilindungi `getServerSession(authOptions)` + `isAdminEmail(email)` (render `AdminUnauthorizedView` jika tidak sah) dan `metadata` `robots: { index: false, follow: false }`.
   - Hitung dari database (`status IN ('PAID', 'PROCESSING', 'COMPLETED')`):
     - Ringkasan **Omzet Hari Ini**, **Omzet Bulan Ini**, **Total Omzet**, **Total Pesanan Lunas**, dan **Rata-rata Nilai Pesanan (AOV)**.
     - Breakdown harian (mis. 14–30 hari terakhir) dan bulanan (mis. 6–12 bulan terakhir).
     - Breakdown per kategori layanan (`Quest`, `Build`, `End-Game`, `Maintenance`, `Multi-Service Cart`), penggunaan `PromoCode`, dan beban kerja per `Booster`.

3. **Editor Harga Admin (`Quest.priceOverride` + `ServicePriceConfig`) & Perlindungan `prisma/seed.ts`**:
   - **Quest Price Override**:
     - Perbarui `app/actions/checkout.ts` (baris ~162 & ~171) dan `components/QuestCatalogUI.tsx` (baris ~116) agar **selalu** membaca `q.priceOverride ?? q.flatPrice` (saat ini masih membaca `q.flatPrice` saja).
     - Perbarui **`prisma/seed.ts`** pada loop Side Quest, Exploration Quest, dan Core Quests: **jangan menimpa** `Quest.priceOverride` yang sudah ada (non-null) di database saat re-seed! Sebelum `upsert`, periksa apakah record sudah memiliki `priceOverride !== null`; jika ya, pertahankan `priceOverride` tersebut dan hitung `flatPrice` / harga efektif tanpa menghapus editan admin. **Tetap dilarang** menambahkan `order.deleteMany()` atau `orderItem.deleteMany()`.
   - **Non-Quest Service Price Config (`ServicePriceConfig`)**:
     - Buat helper server di `lib/pricing-server.ts` (bukan file `'use server'`) untuk membaca `prisma.servicePriceConfig.findMany()` dan menggabungkannya dengan konstanta default SSOT di `lib/pricing.ts` (`ASCENSION_RANKS`, `FORTE_SKILLS`, `ECHO_BUILD_PRICE`, `WEAPON_CONVERTER_DISCOUNT`, `ENDGAME_MODE_PRICES`, `HOLOGRAM_BOSS_PRICE`, `MAINTENANCE_PACKAGES`, `MAINTENANCE_ADDONS`).
     - Teruskan override harga efektif ke komponen katalog (`BuildCatalog`, `MaintenanceCatalog`, `planner/page.tsx`) dan gunakan override yang sama saat kalkulasi ulang server-side di `app/actions/checkout.ts`.
   - **Halaman / Panel Editor Harga (`app/admin/pricing/page.tsx` + `app/actions/pricing-admin.ts`)**:
     - Server Actions di `app/actions/pricing-admin.ts` (`'use server'`, hanya `async function` + type) wajib memeriksa `getAdminSession()`, memvalidasi harga `>= 0` (bilangan bulat IDR), memperbarui `Quest.priceOverride` atau `ServicePriceConfig`, serta melakukan `revalidatePath` untuk `/dashboard`, `/dashboard/planner`, dan `/admin/pricing`.

---

### 5. Checklist Verifikasi Wajib Sebelum Selesai

Jalankan seluruh perintah berikut di terminal (`c:\Users\Muhammad Ulul\.gemini\antigravity-ide\scratch\wuthering-waves-boost-new`) dan pastikan semuanya lulus tanpa error:

1. `npx prisma validate`
2. `npx prisma generate`
3. `npx prisma db push` (atau `npx prisma migrate dev`) jika database lokal terhubung.
4. Uji non-destruktif `prisma/seed.ts`: pastikan jika `Quest.priceOverride` diubah manual atau via admin, menjalankan `npx tsx prisma/seed.ts` **tidak** menimpa `priceOverride` non-null tersebut dan **tidak** menghapus `Order`/`OrderItem`.
5. `npm run lint` — pastikan 0 error (`react-hooks/set-state-in-effect` bersih).
6. `npx tsc --noEmit` — pastikan 0 error TypeScript.
7. `npm run build` — pastikan Turbopack production build sukses.
8. **Smoke Test Fungsional**:
   - **Proof & Reviews**: Set order menjadi `COMPLETED` + isi `proofImageUrl` (`https://...`) via `/admin/orders`; kirim review 1x dari invoice pemilik (cek bahwa order non-`COMPLETED`, review kedua kali, atau caller tanpa sesi/HMAC token ditolak); verifikasi `/` dan `SidebarProfile` di `/dashboard` menampilkan statistik real dari DB tanpa bocornya `gameEmail`/`contactWhatsapp`/`userEmail`/full UUID.
   - **Multi-Service Cart**: Tambahkan Quest + Build + End-Game + Maintenance ke `apiao_cart_v1`, checkout dalam satu klik -> tercipta 1 `Order` dengan `metadata.type === 'MULTI_SERVICE_CART'`, 1 transaksi Midtrans, dan rincian tampil lengkap di `/invoice/[id]`.
   - **Admin Upgrade**: Uji search & pagination di `/admin/orders`, booster assignment, laporan di `/admin/analytics`, dan edit `Quest.priceOverride` / `ServicePriceConfig` yang langsung tercermin di katalog & checkout server.
```
