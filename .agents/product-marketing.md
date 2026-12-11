# Product Marketing Context — Apiao Boost

## 1. Product & Positioning
- **Brand**: Apiao Boost (`https://wuthering-waves-boost.vercel.app`)
- **Category**: Jasa joki dan perawatan akun *Wuthering Waves* berbasis web di Indonesia.
- **Non-Affiliation**: Layanan independen pihak ketiga, tidak berafiliasi dengan Kuro Games / Wuthering Waves.
- **Core Differentiators (Terbukti di Kode)**:
  1. **Tanpa Simpan Password di Website**: Form pemesanan tidak meminta password akun game; koordinasi login/OTP dilakukan langsung via WhatsApp bersama booster.
  2. **100% Manual**: Dikerjakan manusia tanpa cheat, skrip, atau makro.
  3. **Harga Transparan & Kalkulator Otomatis**: Seluruh harga dihitung deterministik di server (`lib/pricing.ts` + `ServicePriceConfig`), mendukung keranjang multi-layanan dan diskon otomatis 10% Full Sub-Region.
  4. **Invoice Privat & Pembayaran Resmi Midtrans**: Transaksi terikat ke akun Google pelanggan (anti-IDOR), mendukung QRIS, E-Wallet, Virtual Account, dan Transfer Bank, serta pelacakan progres & bukti screenshot selesai.

## 2. Target Audience (ICP)
- Pemain *Wuthering Waves* Indonesia (mahasiswa, pekerja kantoran, gamer sibuk) yang tidak punya cukup waktu untuk eksplorasi 100%, daily maintenance, farming Echo, atau clear End-Game (ToA / Whimpering Wastes / Matrix / Hologram), dan sangat khawatir terhadap risiko akun dicuri atau terkena banned.

## 3. Core Services & Real Offers
1. **Eksplorasi Map & Penyelesaian Quest**: Mulai Rp 6.000; **Diskon otomatis 10% saat memilih seluruh area dalam satu Sub-Region penuh**.
2. **Build Karakter & Farming Echo**: Hitung per tahap (Ascension Resonator, Weapon Rank 1–6, Forte Lv. 10, Echo Stats).
3. **Maintenance Akun**: Harian hingga Bulanan (mulai Rp 15.000/hari; Daily 100/100, 60 Astrite, 240 Waveplate).
4. **End-Game Team Planner**: Interaktif dengan sistem Vigor (Tower of Adversity, Whimpering Wastes, Matrix, Tactical Hologram; mulai Rp 50.000).
5. **Promo Dinamis**: Kode promo dikelola penuh dari `/admin/promos` (`PromoCode`) dan otomatis tampil di Kartu Promo Hero bila sedang aktif.

## 4. Brand Voice & Copywriting Guardrails
- **Tone**: **Profesional-Santai ala Gamer** — jelas, hangat, memakai istilah WuWa yang akrab (*Astrite, Waveplate, Echo, ToA, Hologram, Resonator*), menghindari bahasa IT/korporat kaku (*"dihitung ulang di server"*, *"database pesanan"*).
- **No Fake Claims / No Negative Social Proof**:
  - Dilarang mengarang testimoni, angka pelanggan, atau countdown timer palsu.
  - Jangan memajang angka `0 Pesanan Selesai` di landing page sebelum pesanan selesai nyata terkumpul; fokuskan trust awal pada jaminan proses (OTP WA, 100% manual, Midtrans, bukti screenshot di invoice).
- **No AI Tells**: Hindari pola *"bukan cuma X, tapi Y"*, daftar negasi panjang, atau kalimat pemanis tanpa fakta.

## 5. Learnings Log
- **2026-12-12**: Landing page v2 terlalu padat (~620 kata, 6 section) dengan pesan keamanan berulang 3–4 kali dan menampilkan angka `0 Pesanan Selesai`. Disederhanakan ke 4 section inti (Hero + Kartu Promo Dinamis, 4 Layanan Padat, Alur 3 Langkah + Jaminan Aman, FAQ 3 butir + CTA Penutup).
