import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { CreditCard, ExternalLink, PackageCheck, ShoppingBag } from "lucide-react";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { extractServiceItemsFromOrder } from "@/lib/order-summary";
import { PesananSayaLoginPrompt } from "./PesananSayaLoginPrompt";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesanan Saya | Apiao Boost",
  description: "Riwayat pesanan dan progres joki Apiao Boost untuk akun Google Anda.",
  robots: { index: false, follow: false },
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

function formatDate(date: Date) {
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusPillClass(status: string): string {
  switch (status) {
    case "PAID":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "PROCESSING":
      return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
    case "COMPLETED":
      return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    case "EXPIRED":
    case "FAILED":
      return "bg-red-500/15 text-red-300 border-red-500/30";
    case "PENDING":
    default:
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  }
}

export default async function PesananSayaPage() {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email?.trim().toLowerCase() ?? null;

  if (!userEmail) {
    return <PesananSayaLoginPrompt />;
  }

  // Anti-IDOR: query STRICTLY berdasarkan Order.userEmail dari sesi server (JANGAN gunakan gameEmail)
  const orders = await prisma.order.findMany({
    where: { userEmail },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      items: {
        include: {
          quest: { select: { name: true, region: true } },
        },
      },
    },
  });

  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Riwayat Akun</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Pesanan Saya</h1>
            <p className="text-xs text-slate-400 mt-1">Akun Google: {userEmail}</p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-4 py-2.5 text-xs sm:text-sm transition-colors self-start sm:self-auto"
          >
            <ShoppingBag className="h-4 w-4" />
            Pesan Layanan Baru
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 py-16 px-4 text-center space-y-3">
            <PackageCheck className="mx-auto h-10 w-10 text-slate-500" />
            <p className="text-base font-semibold text-slate-200">Belum Ada Riwayat Pesanan</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Pesanan yang Anda buat saat masuk dengan akun Google ini akan otomatis tersimpan di sini.
            </p>
            <div className="pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-950 font-bold px-5 py-2.5 text-sm hover:bg-slate-200 transition-colors"
              >
                Mulai Pesan di Katalog
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const services = extractServiceItemsFromOrder(order.metadata, order.items);
              const progress =
                order.status === "COMPLETED"
                  ? 100
                  : order.status === "PENDING" || order.status === "EXPIRED" || order.status === "FAILED"
                    ? 0
                    : Math.min(100, Math.max(0, order.progress));

              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusPillClass(order.status)}`}
                        >
                          {order.status}
                          {order.status === "PROCESSING" ? ` · ${progress}%` : ""}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatDate(order.createdAt)} · Server {order.gameServer || "-"}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-slate-300 mt-1.5 break-all">{order.id}</p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <span className="block text-[11px] text-slate-400">{order.paymentMethod || "-"}</span>
                      <span className="text-lg font-extrabold text-white tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  {(order.status === "PAID" || order.status === "PROCESSING" || order.status === "COMPLETED") && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Progres Pengerjaan</span>
                        <span className="font-bold text-cyan-400 tabular-nums">{progress}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Service summary */}
                  <ul className="space-y-1.5 text-xs">
                    {services.slice(0, 4).map((s, idx) => (
                      <li key={idx} className="flex justify-between gap-3 text-slate-300">
                        <span className="truncate">
                          {s.label}
                          {s.detail ? <span className="text-slate-500"> — {s.detail}</span> : null}
                        </span>
                        <span className="font-semibold text-slate-200 tabular-nums shrink-0">
                          {formatRupiah(s.price)}
                        </span>
                      </li>
                    ))}
                    {services.length > 4 && (
                      <li className="text-slate-500 italic">...dan {services.length - 4} item lainnya</li>
                    )}
                  </ul>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80">
                    {order.status === "PENDING" && order.paymentUrl && (
                      <a
                        href={order.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold px-4 py-2 text-xs transition-colors"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Bayar Sekarang
                      </a>
                    )}
                    <Link
                      href={`/invoice/${order.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-3.5 py-2 text-xs transition-colors"
                    >
                      Lihat Invoice
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/lacak-pesanan?id=${order.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-semibold px-3.5 py-2 text-xs transition-colors"
                    >
                      Lacak Progres
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
