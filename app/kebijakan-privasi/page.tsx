import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | Apiao Boost",
  description: "Bagaimana Apiao Boost mengumpulkan, menggunakan, dan melindungi data pribadi serta akun game Anda.",
};

const SECTIONS = [
  {
    title: "1. Data yang Kami Kumpulkan",
    body: "Saat Anda melakukan pemesanan di Apiao Boost, kami hanya mengumpulkan informasi minimum yang diperlukan untuk memproses transaksi dan pengerjaan layanan, yaitu: email akun game, pilihan server game, Nomor WhatsApp aktif, catatan opsional (seperti username Discord atau jadwal bermain), serta rincian layanan yang dipesan. Apabila Anda masuk menggunakan Google, kami hanya membaca profil dasar (nama, email, foto profil) untuk keperluan sesi login.",
  },
  {
    title: "2. Penggunaan Data",
    body: "Informasi yang dikumpulkan digunakan semata-mata untuk: (a) menerbitkan tagihan pembayaran melalui Midtrans, (b) menghubungi Anda melalui WhatsApp guna koordinasi akses login/OTP akun game setelah pembayaran berhasil, (c) menjalankan pengerjaan layanan joki sesuai pesanan Anda, dan (d) menampilkan status pengerjaan pesanan secara transparan.",
  },
  {
    title: "3. Perlindungan Data & Kerahasiaan",
    body: "Pada halaman publik seperti Invoice dan Lacak Pesanan, alamat email dan Nomor WhatsApp Anda secara otomatis disamarkan (masked) agar tidak dapat dibaca secara utuh oleh pihak luar. Kami tidak pernah menyimpan kata sandi akun game maupun nomor kartu/rekening pembayaran Anda di server kami; seluruh proses pembayaran ditangani langsung oleh sistem terenkripsi Midtrans.",
  },
  {
    title: "4. Penyimpanan Lokal (LocalStorage) & Layanan Pihak Ketiga",
    body: "Website Apiao Boost menggunakan penyimpanan lokal pada peramban (localStorage) untuk mengingat pilihan layanan sementara sebelum Anda menyelesaikan checkout agar tidak hilang saat halaman dimuat ulang. Kami tidak menjual, menyewakan, atau membagikan data kontak pelanggan kepada pihak ketiga mana pun untuk tujuan pemasaran.",
  },
  {
    title: "5. Hak Pelanggan & Pernyataan Non-Afiliasi",
    body: "Anda berhak meminta pembaruan informasi kontak pada pesanan yang sedang aktif atau meminta penghapusan data kontak pribadi setelah seluruh pesanan selesai dikerjakan dengan menghubungi tim operasional resmi Apiao Boost. Apiao Boost beroperasi secara independen dan tidak berafiliasi dengan Kuro Games.",
  },
];

export default function KebijakanPrivasiPage() {
  return (
    <div className="max-w-3xl mx-auto py-28 px-4 sm:px-6 text-[#F4F2EC]">
      <h1 className="text-4xl md:text-5xl font-bold tracking-[-0.03em] mb-4">Kebijakan Privasi</h1>
      <p className="text-sm text-[#9CA6BA] mb-12">Komitmen perlindungan data pelanggan Apiao Boost</p>

      <div className="space-y-10">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="text-xl font-semibold text-[#F4F2EC] mb-3">{s.title}</h2>
            <p className="text-[#9CA6BA] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>

      <div className="mt-16 border-t border-white/10 pt-8 text-sm text-[#9CA6BA]">
        Lihat juga{" "}
        <Link href="/syarat-ketentuan" className="text-[#E5B95C] hover:text-[#EFC974] underline underline-offset-4 transition-colors">
          Syarat &amp; Ketentuan
        </Link>
        .
      </div>
    </div>
  );
}
