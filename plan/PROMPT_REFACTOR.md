# Prompt Eksekusi Refactoring — Apiao Boost (Ponytail Full)

Bertindaklah sebagai senior fullstack developer untuk proyek **Apiao Boost** (`wuthering-waves-boost`).
Sebelum menulis atau mengubah satu baris kode pun, WAJIB baca file berikut:
1. `AGENTS.md` (seluruh project guardrails wajib dipatuhi 100%)
2. `.agents/skills/ponytail/SKILL.md` — aktifkan mode **Ponytail level `full`** untuk seluruh sesi refactoring ini
3. `.agents/skills/ponytail-audit/SKILL.md` — gunakan sebagai acuan prioritas (correct → safe → holds under load → tested → fast → lean)
4. `.agents/skills/ponytail-review/SKILL.md` — wajib dijalankan sebagai self-review gate atas seluruh diff sebelum deklarasi selesai
5. `.agents/skills/ponytail-debt/SKILL.md` — wajib dijalankan di akhir untuk mengecek debt ledger `shortcut:`

## Aturan Non-Negosiable
- Brand tunggal **Apiao Boost**, bahasa Indonesia di seluruh UI & pesan error.
- File `'use server'` (`app/actions/*.ts`) HANYA boleh mengekspor `async function` dan tipe TypeScript (semua helper sinkron wajib di `lib/`).
- DILARANG memanggil `setState` sinkron di dalam `useEffect`; pertahankan `hooks/useStickyState.ts` & `next/font/local`.
- DILARANG mengubah tampilan visual/kontrak URL halaman pelanggan secara merusak, DILARANG `order.deleteMany()` pada data pelanggan, dan DILARANG menambah package dependency baru (gunakan Node 22 built-in `node:test`).
- Deletion beats addition: utamakan menghapus duplikasi dan kode mati; jangan buat wrapper/abstraksi spekulatif.

## Langkah Eksekusi (3 Tahap Berurutan)

### Tahap 1 — Security Hardening, Race-Condition Fix & Dead Code
1. **`next.config.ts`**: Tambahkan `async headers()` berisi `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, dan `Strict-Transport-Security` (saat `NODE_ENV === "production"`).
2. **`app/api/payment/webhook/route.ts`**: Ubah update status `PAID` dan `EXPIRED` menjadi atomic compare-and-swap (`prisma.order.updateMany` dengan kondisi status) agar dua webhook paralel tidak memicu notifikasi Discord/Resend ganda maupun downgrade status.
3. **`lib/review-token.ts`**: Hapus silent fallback `"apiao-review-fallback"` saat `NODE_ENV === "production"` (fail-closed jika secret tidak tersedia).
4. **`lib/rate-limit.ts`**: Perbaiki `getClientIpFromHeaders()` agar memprioritaskan `x-vercel-forwarded-for`, `cf-connecting-ip`, dan `x-real-ip` sebelum `x-forwarded-for`.
5. **`lib/email.ts`**: Dukung `process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM`.
6. **Dead Code & Unused Deps**:
   - Hapus `app/api/side-quests/route.ts` dan `app/actions/side-quests.ts` (verifikasi ulang 0 caller via grep; perbarui komentar di `lib/pricing.ts`).
   - Hapus `@dnd-kit/core` dan `ts-node` dari `package.json`, tambahkan `"test": "tsx --test tests/*.test.ts"`, lalu jalankan `npm install`.

### Tahap 2 — Konsolidasi Helper Duplikat & Optimasi DB
1. Buat `lib/format.ts` (`formatRupiah`, `formatDateId`, `statusPillClass`) dan `lib/validators.ts` (`UUID_REGEX`, `EMAIL_REGEX`, `isValidUuid`, `isValidEmail`, `isValidHttpsProofUrl`).
2. Ganti seluruh salinan lokal di `app/actions/*.ts`, `app/invoice/[id]/page.tsx`, `app/admin/**`, `app/pesanan-saya/page.tsx`, `app/lacak-pesanan/page.tsx`, `components/**`, `lib/discord.ts`, dan `lib/email.ts` agar mengimpor dari `lib/format.ts` dan `lib/validators.ts`.
3. **`app/admin/analytics/page.tsx`**:
   - Perbaiki perhitungan hari/bulan agar menggunakan zona waktu **`Asia/Jakarta` (WIB)** (bukan UTC server).
   - Gunakan `prisma.order.aggregate` untuk KPI omzet total/hari ini/bulan ini dan batasi `findMany` ke rentang 6 bulan terakhir agar memori tetap terukur.

### Tahap 3 — Konsolidasi Form Checkout, Zero-Dependency Test Suite & Final Review
1. Buat `components/CheckoutFormSection.tsx` untuk menyatukan blok Informasi Akun, Kode Promo, dan Metode Pembayaran yang terduplikasi antara `app/dashboard/DashboardClient.tsx` dan `app/dashboard/planner/PlannerClient.tsx` (pertahankan seluruh key `localStorage` & aksesibilitas label).
2. Buat unit test zero-dependency (`node:test` + `node:assert/strict`):
   - `tests/pricing.test.ts` (SSOT harga Quest/Build/Endgame/Maintenance, overrides, promo & `MIN_PAYABLE_AMOUNT`).
   - `tests/security.test.ts` (HMAC `review-token` & fail-closed, `rate-limit` & prioritas IP, `validators` UUID/email/HTTPS proof URL anti-XSS).
3. Jalankan seluruh verifikasi:
   - `npm test`
   - `npx tsc --noEmit`
   - `npm run lint`
   - `npm run build`
   - Smoke test HTTP security headers & `GET /api/side-quests` (404) pada server sementara port `3005`, lalu hentikan port `3005`.
4. Jalankan self-review menggunakan **`.agents/skills/ponytail-review/SKILL.md`** atas seluruh `git diff` dan tampilkan ringkasan:
   - Perubahan per tahap & jumlah bersih baris/dependency yang dipangkas (`Lean: -N lines, -M dependencies`).
   - Hasil `npm test`, `tsc`, `lint`, `build`, dan smoke test.
   - Daftar `shortcut:` (via `ponytail-debt`) jika ada, serta 1–2 baris penutup khas Ponytail (apa yang dilewati & risiko yang perlu diketahui).
