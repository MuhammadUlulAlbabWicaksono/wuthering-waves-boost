"use client";

import { Search, Loader2, PackageCheck, AlertCircle, ExternalLink, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { trackOrderById, type TrackedOrderDTO } from "@/app/actions/orders";
import { formatDateId as formatDate, formatRupiah } from "@/lib/format";
import { AnimatedShaderBackground } from "@/components/ui/animated-shader-background";

function statusBadgeConfig(status: string) {
  switch (status) {
    case "PAID":
      return {
        label: "PAID · ANTREAN PENGERJAAN",
        pillClass: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
        dotClass: "bg-emerald-400",
        pulse: true,
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
      };
    case "PROCESSING":
      return {
        label: "PROCESSING · SEDANG DIKERJAKAN",
        pillClass: "bg-cyan-500/10 border-cyan-500/30 text-cyan-400",
        dotClass: "bg-cyan-400",
        pulse: true,
        icon: <Loader2 className="h-4 w-4 text-cyan-400 animate-spin" />,
      };
    case "COMPLETED":
      return {
        label: "COMPLETED · SELESAI",
        pillClass: "bg-blue-500/15 border-blue-500/30 text-blue-300",
        dotClass: "bg-blue-400",
        pulse: false,
        icon: <CheckCircle2 className="h-4 w-4 text-blue-400" />,
      };
    case "EXPIRED":
      return {
        label: "EXPIRED · KEDALUWARSA",
        pillClass: "bg-red-500/10 border-red-500/30 text-red-400",
        dotClass: "bg-red-400",
        pulse: false,
        icon: <XCircle className="h-4 w-4 text-red-400" />,
      };
    case "FAILED":
      return {
        label: "FAILED · PEMBAYARAN GAGAL",
        pillClass: "bg-red-500/10 border-red-500/30 text-red-400",
        dotClass: "bg-red-400",
        pulse: false,
        icon: <AlertCircle className="h-4 w-4 text-red-400" />,
      };
    case "PENDING":
    default:
      return {
        label: "PENDING · MENUNGGU PEMBAYARAN",
        pillClass: "bg-amber-500/10 border-amber-500/30 text-amber-300",
        dotClass: "bg-amber-400",
        pulse: true,
        icon: <Clock className="h-4 w-4 text-amber-400" />,
      };
  }
}

function LacakPesananContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialId = searchParams.get("id") ?? "";
  const [searchQuery, setSearchQuery] = useState(initialId);
  const [isSearching, setIsSearching] = useState(() => Boolean(initialId.trim()));
  const [order, setOrder] = useState<TrackedOrderDTO | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runLookup = useCallback(async (idToLookup: string) => {
    const trimmed = idToLookup.trim();
    if (!trimmed) return;
    setIsSearching(true);
    setErrorMessage(null);
    try {
      const res = await trackOrderById(trimmed);
      if (res.success) {
        setOrder(res.order);
      } else {
        setOrder(null);
        setErrorMessage(res.message);
      }
    } catch (err) {
      console.error("Failed to track order:", err);
      setOrder(null);
      setErrorMessage("Terjadi kendala saat menghubungi server. Silakan coba lagi.");
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const trimmed = initialId.trim();
    if (!trimmed) return;
    let cancelled = false;
    trackOrderById(trimmed)
      .then((res) => {
        if (cancelled) return;
        if (res.success) {
          setOrder(res.order);
          setErrorMessage(null);
        } else {
          setOrder(null);
          setErrorMessage(res.message);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to track order:", err);
        setOrder(null);
        setErrorMessage("Terjadi kendala saat menghubungi server. Silakan coba lagi.");
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    router.replace(`${pathname}?id=${encodeURIComponent(trimmed)}`, { scroll: false });
    void runLookup(trimmed);
  };

  const badge = order ? statusBadgeConfig(order.status) : null;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#090B10]">
      <AnimatedShaderBackground />
      {/* Scrim gelap ringan hanya di belakang form agar shader asli tampil utuh namun teks tetap terbaca */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(54%_44%_at_50%_38%,rgba(9,11,16,0.55)_0%,rgba(9,11,16,0.12)_65%,transparent_100%)]"
      />

      <div className="relative z-10 flex min-h-screen flex-col items-center pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-2xl mx-auto text-center space-y-5 mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-[#F4F2EC] tracking-[-0.03em] text-balance">
            Lacak Progres Pesanan
          </h1>
          <p className="text-[#9CA6BA] text-base sm:text-lg">
            Masukkan <span className="text-[#F4F2EC] font-medium">No Invoice</span> dari halaman tagihan Anda untuk melihat status pembayaran dan progres pengerjaan secara real-time.
          </p>

          <form onSubmit={handleSearch} className="relative mt-8 max-w-xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <label htmlFor="track-invoice-id" className="sr-only">
                No Invoice Pesanan
              </label>
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-[#8591A6]" />
              </div>
              <input
                id="track-invoice-id"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Contoh: 550e8400-e29b-41d4-a716-446655440000"
                className="w-full pl-11 pr-4 py-4 bg-[#11151E]/90 backdrop-blur-md border border-white/[0.12] rounded-xl text-[#F4F2EC] placeholder-[#8591A6] focus-visible:outline-none focus-visible:border-[#D1A450] focus-visible:ring-2 focus-visible:ring-[#D1A450]/45 transition-colors font-mono text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-8 py-4 bg-[#D1A450] hover:bg-[#F2D7A4] text-[#090B10] font-bold rounded-xl transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              {isSearching ? <Loader2 className="h-5 w-5 animate-spin" /> : "Lacak"}
            </button>
          </form>
        </div>

        {errorMessage && (
          <div className="w-full max-w-2xl mx-auto rounded-2xl border border-red-500/30 bg-[#11151E]/92 backdrop-blur-md p-5 flex items-start gap-3 text-red-200">
            <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {order && badge && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl mx-auto bg-[#11151E]/90 backdrop-blur-md border border-white/[0.1] rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-black/50"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-white/[0.08]">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-[#9CA6BA] font-semibold">No Invoice</p>
                <h2 className="text-sm sm:text-base font-mono font-bold text-[#F4F2EC] break-all mt-1">{order.id}</h2>
                <p className="text-[#9CA6BA] text-xs mt-1.5">
                  Dibuat: {formatDate(order.createdAtIso)} · Server {order.gameServer || "-"}
                </p>
              </div>

              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border shrink-0 ${badge.pillClass}`}>
                {badge.pulse ? (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${badge.dotClass}`} />
                    <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${badge.dotClass}`} />
                  </span>
                ) : (
                  badge.icon
                )}
                <span className="text-xs font-bold tracking-wide">{badge.label}</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[#C3CBD9] font-medium">Progres Pengerjaan</span>
                <span className="text-[#2DD4BF] font-bold tabular-nums">{order.progress}%</span>
              </div>
              <div className="w-full h-2.5 bg-[#181E2B] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#D1A450] to-[#2DD4BF] rounded-full transition-all duration-500"
                  style={{ width: `${order.progress}%` }}
                />
              </div>
            </div>

            {/* Services List */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#9CA6BA]">
                Rincian Layanan ({order.serviceItems.length})
              </h3>
              <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#090B10]/70 px-4">
                {order.serviceItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-start gap-3 py-3.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="p-2 bg-[#181E2B] rounded-lg shrink-0 mt-0.5">
                        <PackageCheck className="w-4 h-4 text-[#D1A450]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[#F4F2EC] text-sm font-medium">{item.label}</p>
                        {item.detail && <p className="text-[#9CA6BA] text-xs mt-0.5">{item.detail}</p>}
                      </div>
                    </div>
                    <span className="text-[#F4F2EC] text-sm font-semibold tabular-nums shrink-0">
                      {formatRupiah(item.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Total & Link Invoice */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
              <div>
                <span className="text-xs text-[#9CA6BA] block">Total Tagihan ({order.paymentMethod || "-"})</span>
                <span className="text-xl font-extrabold text-[#F4F2EC] tabular-nums">{formatRupiah(order.totalAmount)}</span>
              </div>

              <Link
                href={`/invoice/${order.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D1A450] hover:bg-[#F2D7A4] text-[#090B10] font-bold px-5 py-2.5 text-sm transition-colors"
              >
                {order.status === "PENDING" ? "Buka Invoice & Bayar" : "Lihat Detail Invoice"}
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </div>

      {/* Smooth fade ke #090B10 agar transisi ke compact footer menyatu tanpa garis potong keras */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-[2] -mt-24 h-24 w-full bg-gradient-to-b from-transparent via-[#090B10]/75 to-[#090B10]"
      />
    </div>
  );
}

export default function LacakPesananPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090B10] flex items-center justify-center text-[#9CA6BA]">
          Memuat halaman pelacakan...
        </div>
      }
    >
      <LacakPesananContent />
    </Suspense>
  );
}
