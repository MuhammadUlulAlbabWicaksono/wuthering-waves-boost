# Prompt Eksekusi — Fase A: Hardening Production & Go-Live Vercel (Apiao Boost)

Salin dan jalankan seluruh prompt di bawah ini sebagai instruksi kerja lengkap untuk mengeksekusi **Fase A** pada repositori `wuthering-waves-boost-new` (**Apiao Boost**).

---

```markdown
Kamu adalah Senior Full-Stack Engineer yang bertugas mengeksekusi **Fase A (Hardening Production & Go-Live Vercel)** pada repositori **Apiao Boost** (`wuthering-waves-boost`).

## 1. Bacaan Wajib Sebelum Menulis Kode
Sebelum menyentuh file apa pun, baca terlebih dahulu:
1. `AGENTS.md` (patuhi seluruh guardrail proyek tanpa pengecualian).
2. `plan/PLAN.md` (Bagian 1, Bagian 2 — Fase A, Bagian 5, dan Bagian 6).
3. Dokumentasi lokal Next.js 16.3.6 di `node_modules/next/dist/docs/`:
   - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/robots.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`
   - `node_modules/next/dist/docs/01-app/01-getting-started/14-metadata-and-og-images.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-server.md`
   - `node_modules/next/dist/docs/01-app/02-guides/server-actions.md`
   - `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/headers.md`
   - `node_modules/next/dist/docs/01-app/02-guides/production-checklist.md`
   - `node_modules/next/dist/docs/01-app/01-getting-started/17-deploying.md`

## 2. Guardrail Proyek yang Tidak Boleh Dilanggar
- Gunakan brand tunggal **Apiao Boost** dengan Bahasa Indonesia yang konsisten.
- File `'use server'` (`app/actions/checkout.ts`, `app/actions/orders.ts`) **HANYA** boleh mengekspor `async function` dan tipe TypeScript — letakkan seluruh fungsi/konstanta rate limiter di `lib/rate-limit.ts`.
- Jangan ubah `next/font/local` di `app/layout.tsx` ke `next/font/google`.
- Jangan ubah `prisma/schema.prisma`, `lib/prisma.ts`, atau isi data order pada Fase A.
- Jangan panggil `setState` secara sinkron di dalam `useEffect`.

## 3. Daftar File Target Fase A

### File Baru yang Harus Dibuat
1. `lib/rate-limit.ts`
2. `app/error.tsx`
3. `app/not-found.tsx`
4. `app/dashboard/loading.tsx`
5. `app/robots.ts`
6. `app/sitemap.ts`
7. `public/image/background/background.webp` (hasil konversi dari `public/image/background/background.png`, **< 300 KB**)

### File Eksisting yang Harus Dimodifikasi
1. `app/actions/checkout.ts` (tambahkan rate limit pada `processCheckout`)
2. `app/actions/orders.ts` (tambahkan rate limit pada `trackOrderById`)
3. `app/api/payment/webhook/route.ts` (tambahkan proteksi abuse malformed/invalid-signature tanpa memblokir retry Midtrans yang valid)
4. `app/dashboard/DashboardClient.tsx` (ganti referensi `/image/background/background.png` di baris ~336 ke `/image/background/background.webp`)
5. `app/dashboard/planner/page.tsx` (ganti referensi `/image/background/background.png` di baris ~703 ke `/image/background/background.webp`)
6. `app/layout.tsx` (tambahkan `metadataBase`, `openGraph`, `twitter`, `alternates.canonical` dengan tetap mempertahankan `next/font/local`)

*(Hapus `public/image/background/background.png` setelah `background.webp` selesai dibuat dan teruji.)*

## 4. Spesifikasi Teknis Detail per Tugas

### Tugas 1 — Rate Limiter (`lib/rate-limit.ts`) & Penerapannya
1. Buat `lib/rate-limit.ts` yang mengekspor:
   - `RateLimitOptions` (`{ limit: number; windowMs: number }`)
   - `RateLimitResult` (`{ allowed: boolean; remaining: number; resetAt: number }`)
   - `getClientIpFromHeaders(headerList: Headers): string` (parsing `x-forwarded-for` IP pertama, fallback `x-real-ip`, fallback `'unknown'`).
   - `checkRateLimit(key: string, options: RateLimitOptions): Promise<RateLimitResult>` menggunakan sliding-window in-memory dengan pembersihan entry kedaluwarsa (bounded memory), serta dukungan opsional Upstash Redis REST (`UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`) bila tersedia di environment.
2. Pada `app/actions/checkout.ts` (`processCheckout`):
   - Baca `const h = await headers()` (`next/headers`), ambil IP via `getClientIpFromHeaders(h)`, jalankan `checkRateLimit('checkout:' + ip, { limit: 5, windowMs: 60_000 })`.
   - Jika `!allowed`, kembalikan `{ success: false, message: 'Terlalu banyak percobaan checkout. Silakan tunggu 1 menit lalu coba lagi.' }`.
3. Pada `app/actions/orders.ts` (`trackOrderById`):
   - Baca `const h = await headers()`, ambil IP, jalankan `checkRateLimit('track:' + ip, { limit: 20, windowMs: 60_000 })`.
   - Jika `!allowed`, kembalikan `{ success: false, message: 'Terlalu banyak permintaan pelacakan. Coba lagi sebentar.' }`.
4. **INVARIAN WAJIB WEBHOOK (`app/api/payment/webhook/route.ts`)**:
   - **DILARANG** membatasi dengan `429` terhadap request notifikasi Midtrans yang valid signature-nya, karena burst/retry dari IP bersama Midtrans bisa membuat pembayaran `settlement`/`capture` gagal tercatat.
   - Implementasikan urutan berikut di `POST(req: Request)`:
     1. Pastikan `MIDTRANS_SERVER_KEY` tersedia.
     2. Parse JSON dengan aman (`try/catch`). Jika JSON tidak valid atau `order_id`/`signature_key` kosong -> cek `checkRateLimit('webhook-bad:' + ip, { limit: 15, windowMs: 60_000 })`, kembalikan `429` jika melebihi limit, selain itu `400`.
     3. Verifikasi `verifyMidtransSignature(expectedHash, signature_key)` **TERLEBIH DAHULU**.
     4. Jika signature **TIDAK VALID** -> cek `checkRateLimit('webhook-bad:' + ip, { limit: 15, windowMs: 60_000 })`, log IP + `order_id`, kembalikan `429` jika melebihi limit atau `400` (`Invalid signature`).
     5. Jika signature **VALID**, JANGAN PERNAH return `429` — lanjutkan proses verifikasi `order`, `gross_amount`, idempotency, update `PAID`/`EXPIRED`, dan `notifyOrderPaidToDiscord(fullOrder)`.

### Tugas 2 — Custom Error, Not-Found & Loading Boundaries
1. **`app/error.tsx`**:
   - Wajib `'use client'`.
   - Gunakan signature Next.js 16: `{ error, retry }: { error: Error & { digest?: string }; retry: () => void }` (sesuai `error.md`, JANGAN gunakan `reset` sebagai aksi utama).
   - Catat `error` di `useEffect`, tampilkan UI dark-slate Apiao Boost dalam Bahasa Indonesia, tampilkan `error.digest` bila ada (jangan tampilkan stack trace), tombol `"Coba Lagi"` yang memanggil `retry()`, dan `<Link href="/">Kembali ke Beranda</Link>`.
2. **`app/not-found.tsx`**:
   - Tampilkan halaman 404 berbahasa Indonesia yang konsisten dengan tema `bg-slate-950 text-slate-100`, tombol ke `"/"` dan `"/dashboard"`.
3. **`app/dashboard/loading.tsx`**:
   - Tampilkan skeleton layout 12-kolom (`lg:col-span-3` sidebar + `lg:col-span-9` tab & kartu katalog) dengan `animate-pulse` dan background `bg-slate-950` agar transisi ke `/dashboard` mulus.

### Tugas 3 — Optimasi `background.png` ke `background.webp` (< 300 KB)
1. Konversi `public/image/background/background.png` (3.74 MB) ke `public/image/background/background.webp` dengan ukuran file final **di bawah 300 KB** (mis. menggunakan skrip Node sementara berbasis `sharp` di luar repo atau tool CLI lokal — pastikan tidak meninggalkan skrip temp di repo dan tidak menambahkan dependency yang tidak perlu ke `package.json` jika hanya dipakai sekali).
2. Perbarui **KEDUA** file yang memakainya:
   - `app/dashboard/DashboardClient.tsx`: ganti `'/image/background/background.png'` menjadi `'/image/background/background.webp'`.
   - `app/dashboard/planner/page.tsx`: ganti `'/image/background/background.png'` menjadi `'/image/background/background.webp'`.
3. Pastikan tidak ada lagi referensi `background.png` di seluruh codebase, lalu hapus `public/image/background/background.png`.

### Tugas 4 — SEO (`app/robots.ts`, `app/sitemap.ts`, `app/layout.tsx`)
1. Buat `app/robots.ts` bertipe `MetadataRoute.Robots`:
   - `rules`: `userAgent: '*'`, `allow: ['/', '/dashboard', '/dashboard/planner', '/lacak-pesanan', '/syarat-ketentuan', '/kebijakan-privasi']`, `disallow: ['/admin/', '/invoice/', '/pesanan-saya', '/api/']`.
   - `sitemap: `${baseUrl}/sitemap.xml`` (ambil `baseUrl` dari `NEXT_PUBLIC_SITE_URL` || `NEXTAUTH_URL` || `'http://localhost:3000'`, tanpa trailing slash).
2. Buat `app/sitemap.ts` bertipe `MetadataRoute.Sitemap` berisi URL publik kanonis: `/`, `/dashboard`, `/dashboard/planner`, `/lacak-pesanan`, `/syarat-ketentuan`, `/kebijakan-privasi`.
3. Perbarui `metadata` di `app/layout.tsx`:
   - Tambahkan `metadataBase`, `alternates: { canonical: '/' }`, `openGraph` (`type: 'website'`, `locale: 'id_ID'`, `siteName: 'Apiao Boost'`, `title`, `description`), dan `twitter` (`card: 'summary_large_image'`, `title`, `description`).
   - Pertahankan `geistSans` & `geistMono` menggunakan `next/font/local`.

## 5. Verifikasi Akhir Wajib
Setelah seluruh perubahan selesai, jalankan dan pastikan semuanya lolos tanpa error:
1. Cek ukuran `public/image/background/background.webp` (< 300 KB) dan pastikan tidak ada sisa referensi `background.png`.
2. `npm run lint`
3. `npx tsc --noEmit`
4. `npm run build`
5. `git status --short` dan `git ls-files public/image/` (pastikan casing lowercase konsisten dan tidak ada file temp tertinggal).
6. Ringkas hasil perubahan, ukuran `background.webp`, dan berikan **Vercel Go-Live Checklist** (env vars, Google OAuth callback, Midtrans webhook URL) pada laporan akhir.
```
