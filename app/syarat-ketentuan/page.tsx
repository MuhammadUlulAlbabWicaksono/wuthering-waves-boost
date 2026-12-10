import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan | Apiao Boost",
  description: "Syarat dan ketentuan penggunaan layanan joki Wuthering Waves Apiao Boost.",
};

const SECTIONS = [
  {
    title: "1. Cakupan Layanan",
    body: "Apiao Boost menyediakan layanan bantuan pengerjaan konten dalam game Wuthering Waves secara manual (100% tanpa cheat, bot, makro ilegal, atau modifikasi klien), meliputi Eksplorasi Map, Penyelesaian Quest, Build Karakter, dan konten End-Game sesuai rincian pesanan yang tertera pada halaman Invoice resmi.",
  },
  {
    title: "2. Keamanan Akun & Koordinasi Pengerjaan",
    body: "Apiao Boost tidak pernah meminta atau menyimpan kata sandi akun game Anda melalui formulir website. Setelah pembayaran terkonfirmasi lunas, tim booster resmi kami akan menghubungi Nomor WhatsApp yang Anda cantumkan pada pesanan untuk melakukan koordinasi login atau kode verifikasi (OTP). Selama status pesanan sedang dikerjakan (PROCESSING), pelanggan dimohon tidak melakukan login ke dalam game tanpa konfirmasi terlebih dahulu agar progres tidak terputus.",
  },
  {
    title: "3. Pemesanan & Pembayaran",
    body: "Seluruh harga layanan dihitung secara otomatis oleh sistem server Apiao Boost dalam mata uang Rupiah (IDR) dan diproses melalui gerbang pembayaran resmi Midtrans. Tagihan yang belum dibayar hingga melewati batas waktu 24 jam akan otomatis kedaluwarsa (EXPIRED), dan pelanggan dapat membuat pesanan baru kapan saja melalui halaman katalog.",
  },
  {
    title: "4. Kebijakan Pembatalan & Pengembalian Dana (Refund)",
    body: "Pengembalian dana penuh hanya dapat diajukan apabila pesanan telah dibayar namun pengerjaan belum dimulai sama sekali oleh tim booster kami dalam waktu lebih dari 24 jam sejak konfirmasi akses akun diberikan. Apabila pengerjaan telah dimulai, pengembalian dana penuh tidak berlaku; namun jika terdapat kendala teknis dari pihak Apiao Boost yang membuat pesanan tidak dapat diselesaikan, pengembalian dana akan dihitung secara proporsional berdasarkan sisa layanan yang belum dikerjakan.",
  },
  {
    title: "5. Pembatasan Tanggung Jawab & Perubahan Ketentuan",
    body: "Pelanggan bertanggung jawab memastikan akun game tidak sedang dalam status pelanggaran sebelum diserahkan kepada kami, serta disarankan mengganti kata sandi secara berkala setelah pesanan selesai (COMPLETED). Apiao Boost berhak memperbarui Syarat & Ketentuan ini sewaktu-waktu, dan ketentuan yang berlaku pada suatu pesanan adalah ketentuan yang tercantum pada saat transaksi dibuat.",
  },
  {
    title: "6. Pernyataan Non-Afiliasi & Hak Kekayaan Intelektual",
    body: "Apiao Boost adalah penyedia jasa independen pihak ketiga dan tidak berafiliasi dengan, disponsori, maupun disetujui secara resmi oleh Kuro Games. Seluruh nama game, istilah, dan merek dagang terkait merupakan hak milik pemilik masing-masing. Seluruh desain visual dan elemen grafis pada website ini dibuat secara orisinal untuk identitas Apiao Boost.",
  },
];

export default function SyaratKetentuanPage() {
  return (
    <div className="max-w-3xl mx-auto py-28 px-4 sm:px-6 text-[#F4F2EC]">
      <h1 className="text-4xl md:text-5xl font-bold tracking-[-0.03em] mb-4">Syarat &amp; Ketentuan</h1>
      <p className="text-sm text-[#9CA6BA] mb-12">Berlaku efektif untuk seluruh transaksi di Apiao Boost</p>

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
        <Link href="/kebijakan-privasi" className="text-[#E5B95C] hover:text-[#EFC974] underline underline-offset-4 transition-colors">
          Kebijakan Privasi
        </Link>
        .
      </div>
    </div>
  );
}
