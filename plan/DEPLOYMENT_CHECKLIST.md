# Checklist Go-Live & Deployment Vercel — Apiao Boost

Gunakan panduan ini untuk meluncurkan **Apiao Boost** ke produksi secara aman.

---

## 1. Commit & Push ke GitHub
Pastikan tidak ada file `.env` / `.env.local` yang ikut ter-commit (`.gitignore` sudah memblokir `.env*` kecuali `.env.example`):

```powershell
git add -A
git status --short
git commit -m "feat: Apiao Boost production hardening, scale-up Fase A-C, and QA fixes"
git push origin main
```

---

## 2. Import & Konfigurasi di Vercel
1. Buka [Vercel Dashboard](https://vercel.com/new) → Import repositori GitHub proyek ini.
2. Framework Preset: **Next.js** (otomatis terdeteksi).
3. Build Command: `npm run build` (otomatis menjalankan `prisma generate` jika sudah di `package.json`, atau pastikan `npx prisma generate --config prisma7.config.ts && next build`).
4. Masuk ke **Settings → Environment Variables** dan masukkan semua variabel dari [.env.example](../.env.example):
   - **Wajib**: `DATABASE_URL`, `NEXTAUTH_URL` (`https://<domain-anda>`), `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`, `MIDTRANS_IS_PRODUCTION`, `MIDTRANS_MERCHANT_ID`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_SITE_URL` (`https://<domain-anda>`), `NEXT_PUBLIC_WHATSAPP_NUMBER` (`628...`).
   - **Opsional (disarankan)**: `DISCORD_WEBHOOK_URL`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
5. Klik **Deploy**.

---

## 3. Konfigurasi Google Cloud Console (OAuth)
1. Buka **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID**.
2. Pada **Authorized JavaScript origins**, tambahkan:
   - `https://<domain-anda>`
3. Pada **Authorized redirect URIs**, tambahkan:
   - `https://<domain-anda>/api/auth/callback/google`
4. Simpan perubahan.

---

## 4. Konfigurasi Midtrans Dashboard
1. Masuk ke **Midtrans Dashboard** (pilih environment **Sandbox** atau **Production** sesuai `MIDTRANS_IS_PRODUCTION`).
2. Buka **Settings → Configuration**.
3. Isi **Payment Notification URL** dengan:
   - `https://<domain-anda>/api/payment/webhook`
4. Isi **Finish Redirect URL** (opsional) dengan:
   - `https://<domain-anda>/lacak-pesanan`
5. Simpan.

---

## 5. Verifikasi Pasca-Deploy (Smoke Test)
- [ ] Buka `https://<domain-anda>/` → pastikan brand **Apiao Boost**, tombol **Tanya CS WA** mengarah ke `wa.me/628...`, dan tidak ada gambar rusak.
- [ ] Buka `https://<domain-anda>/robots.txt` dan `https://<domain-anda>/sitemap.xml` → pastikan domain sudah mengarah ke domain produksi (bukan `localhost`).
- [ ] Login ke `https://<domain-anda>/admin/orders` dengan akun Google admin (`ADMIN_EMAILS`).
- [ ] Buat 1 kode promo peluncuran di `/admin/promos` dan tambahkan profil booster di `/admin/orders`.
- [ ] Uji 1 transaksi kecil (atau mode Sandbox terlebih dahulu) sampai status berubah ke `PAID` otomatis via webhook.
