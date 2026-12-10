# PRODUCT.md — Apiao Boost

## Identitas Produk
- **Nama Brand**: Apiao Boost
- **Bahasa**: Bahasa Indonesia
- **Domain Bisnis**: Layanan jasa joki profesional independen untuk pemain Wuthering Waves (eksplorasi map, penyelesaian quest, build karakter, maintenance akun harian/mingguan/bulanan, serta clear konten End-Game).
- **Status Legal**: Penyedia jasa pihak ketiga independen — **tidak berafiliasi** dengan Kuro Games. Seluruh visual situs 100% orisinal (zero official game art).

## Pengguna & Mode Permukaan
| Permukaan | Pengguna | Mode (`impeccable`) | Tujuan Utama |
|---|---|---|---|
| `/` | Calon pelanggan | **Persuade** | Memahami layanan, melihat transparansi harga & testimoni terverifikasi, masuk ke katalog |
| `/dashboard`, `/dashboard/planner` | Pelanggan | **Operate** | Memilih layanan, menghitung harga akurat, tambah keranjang, login Google & checkout Midtrans |
| `/invoice/[id]`, `/lacak-pesanan`, `/pesanan-saya` | Pelanggan | **Operate** | Membayar tagihan, memantau progres real-time, melihat bukti HTTPS, memberi ulasan |
| `/admin/*`, `/booster` | Owner / Staf / Booster | **Operate** | Mengelola pesanan, role RBAC, promo, harga override, omzet WIB, dan progres pengerjaan |

## Janji Produk
1. **Tanpa simpan password di web** — koordinasi login/OTP dilakukan langsung melalui WhatsApp setelah pembayaran dikonfirmasi.
2. **Harga transparan & pasti** — dihitung seragam dari *single source of truth* server (`lib/pricing.ts`), tanpa biaya tersembunyi.
3. **Privasi akun & invoice terlindungi** — wajib login Google saat checkout; invoice terkunci ke pemilik, Admin, atau Booster yang ditugaskan.
