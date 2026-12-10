"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import toast from "react-hot-toast";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImageIcon,
  LogIn,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  UserPlus,
  Users,
} from "lucide-react";
import AdminNav from "@/components/admin/AdminNav";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/pricing";
import { assignBoosterAdmin, updateOrderStatusAdmin, upsertBoosterAdmin } from "@/app/actions/orders";
import { updateOrderProofAdmin } from "@/app/actions/reviews";
import type { TrackedServiceItem } from "@/lib/order-summary";

export interface AdminBoosterOption {
  id: string;
  name: string;
  discordTag: string | null;
  whatsapp: string | null;
  specialty: string | null;
  isActive: boolean;
}

export interface AdminOrderRow {
  id: string;
  status: string;
  progress: number;
  totalAmount: number;
  discountAmount: number;
  paymentMethod: string;
  loginMethod: string;
  gameEmail: string;
  userEmail: string | null;
  gameServer: string;
  contactWhatsapp: string;
  whatsappUrl: string | null;
  customerNote: string | null;
  proofImageUrl: string | null;
  rating: number | null;
  assignedBoosterId: string | null;
  createdAtIso: string;
  serviceItems: TrackedServiceItem[];
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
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

export function AdminUnauthorizedView({ signedInEmail }: { signedInEmail?: string | null }) {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-5 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 border border-red-500/20 text-red-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-white">Akses Khusus Admin Apiao Boost</h1>
        {signedInEmail ? (
          <p className="text-sm text-slate-400 leading-relaxed">
            Akun <span className="text-slate-200 font-medium">{signedInEmail}</span> tidak terdaftar di{" "}
            <code className="text-xs bg-slate-800 px-1.5 py-0.5 rounded">ADMIN_EMAILS</code>. Silakan masuk dengan akun Google admin yang sah.
          </p>
        ) : (
          <p className="text-sm text-slate-400 leading-relaxed">
            Silakan masuk menggunakan akun Google yang terdaftar sebagai administrator untuk mengelola pesanan masuk.
          </p>
        )}
        <button
          type="button"
          onClick={() => signIn("google", { callbackUrl: "/admin/orders" })}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-3 text-sm transition-colors"
        >
          <LogIn className="h-4 w-4" />
          Masuk dengan Google Admin
        </button>
      </div>
    </div>
  );
}

function OrderCardEditor({
  order,
  boosters,
}: {
  order: AdminOrderRow;
  boosters: AdminBoosterOption[];
}) {
  const [status, setStatus] = useState<string>(order.status);
  const [progress, setProgress] = useState<number>(order.progress);
  const [proofUrl, setProofUrl] = useState<string>(order.proofImageUrl ?? "");
  const [boosterId, setBoosterId] = useState<string>(order.assignedBoosterId ?? "");
  const [isPending, startTransition] = useTransition();

  const hasStatusChanges = status !== order.status || progress !== order.progress;
  const hasProofChanges = proofUrl.trim() !== (order.proofImageUrl ?? "");
  const hasBoosterChanges = boosterId !== (order.assignedBoosterId ?? "");

  const handleStatusSelect = (next: string) => {
    setStatus(next);
    if (next === "COMPLETED") setProgress(100);
    else if (next === "PENDING" || next === "EXPIRED" || next === "FAILED") setProgress(0);
    else if (next === "PROCESSING" && progress === 0) setProgress(25);
  };

  const handleSaveStatus = () => {
    startTransition(async () => {
      const res = await updateOrderStatusAdmin({
        orderId: order.id,
        status: status as OrderStatus,
        progress,
      });
      if (res.success) {
        toast.success(`Status diperbarui ke ${status}`);
      } else {
        toast.error(res.message || "Gagal memperbarui status");
      }
    });
  };

  const handleSaveProof = () => {
    startTransition(async () => {
      const res = await updateOrderProofAdmin({
        orderId: order.id,
        proofImageUrl: proofUrl.trim() || null,
      });
      if (res.success) {
        toast.success(res.message || "Bukti pengerjaan disimpan");
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleSaveBooster = (nextBoosterId: string) => {
    setBoosterId(nextBoosterId);
    startTransition(async () => {
      const res = await assignBoosterAdmin({
        orderId: order.id,
        boosterId: nextBoosterId || null,
      });
      if (res.success) {
        toast.success("Penugasan booster diperbarui");
      } else {
        toast.error(res.message || "Gagal memperbarui booster");
      }
    });
  };

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6 space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusPillClass(order.status)}`}>
              {order.status}
              {order.status === "PROCESSING" ? ` · ${order.progress}%` : ""}
            </span>
            <span className="text-xs text-slate-400">{formatDate(order.createdAtIso)}</span>
            {order.rating !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {order.rating}/5
              </span>
            )}
          </div>
          <p className="font-mono text-xs sm:text-sm text-slate-200 mt-1.5 break-all">{order.id}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-left sm:text-right">
            <span className="block text-[11px] uppercase tracking-wider text-slate-400">
              {order.paymentMethod || "-"}
              {order.discountAmount > 0 ? ` · Diskon -${formatRupiah(order.discountAmount)}` : ""}
            </span>
            <span className="text-lg font-extrabold text-white tabular-nums">{formatRupiah(order.totalAmount)}</span>
          </div>
          <Link
            href={`/invoice/${order.id}`}
            target="_blank"
            className="p-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
            title="Buka halaman Invoice"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Customer & Game Account */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-3.5">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1">Akun Game</span>
          <p className="font-semibold text-white break-all">{order.gameEmail || "-"}</p>
          <p className="text-xs text-slate-400 mt-0.5">
            {order.loginMethod || "-"} · Server <span className="text-cyan-400 font-semibold">{order.gameServer || "-"}</span>
          </p>
          {order.userEmail && <p className="text-[11px] text-slate-500 mt-1 truncate">Google: {order.userEmail}</p>}
        </div>

        <div className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1">WhatsApp Pelanggan</span>
            <p className="font-semibold text-white truncate">{order.contactWhatsapp || "-"}</p>
          </div>
          {order.whatsappUrl && (
            <a
              href={order.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-2 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Chat WA
            </a>
          )}
        </div>

        <div className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-3.5">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1">Catatan / Discord</span>
          <p className="text-slate-200 text-xs leading-relaxed break-words">
            {order.customerNote?.trim() || <span className="text-slate-500 italic">Tidak ada catatan</span>}
          </p>
        </div>
      </div>

      {/* Services */}
      <div className="rounded-xl bg-slate-950/40 border border-slate-800/80 p-3.5">
        <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-2">
          Rincian Layanan ({order.serviceItems.length})
        </span>
        <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          {order.serviceItems.map((it, i) => (
            <li key={i} className="flex items-start justify-between gap-3 text-xs">
              <span className="text-slate-200">
                {it.label}
                {it.detail ? <span className="text-slate-400"> — {it.detail}</span> : null}
              </span>
              <span className="text-slate-300 font-medium tabular-nums shrink-0">{formatRupiah(it.price)}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Proof URL + Booster Assignment */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-800/80">
        <div className="md:col-span-7 flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1">
            <label htmlFor={`proof-${order.id}`} className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
              <ImageIcon className="h-3.5 w-3.5 text-cyan-400" />
              URL Bukti Pengerjaan (HTTPS)
            </label>
            <input
              id={`proof-${order.id}`}
              type="url"
              placeholder="https://... (Vercel Blob / Imgur / Cloudinary)"
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="button"
            disabled={isPending || !hasProofChanges}
            onClick={handleSaveProof}
            className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-40 px-3.5 py-2 text-xs font-bold text-cyan-300 shrink-0"
          >
            Simpan Bukti
          </button>
        </div>

        <div className="md:col-span-5">
          <label htmlFor={`booster-${order.id}`} className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            Penugasan Booster
          </label>
          <select
            id={`booster-${order.id}`}
            value={boosterId}
            disabled={isPending && hasBoosterChanges}
            onChange={(e) => handleSaveBooster(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="">— Belum Ditugaskan (Owner) —</option>
            {boosters
              .filter((b) => b.isActive || b.id === boosterId)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.specialty ? ` (${b.specialty})` : ""}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Status & Progress Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-4 pt-2 border-t border-slate-800/80">
        <div className="sm:w-52">
          <label htmlFor={`status-${order.id}`} className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Status Pesanan
          </label>
          <select
            id={`status-${order.id}`}
            value={status}
            onChange={(e) => handleStatusSelect(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`prog-${order.id}`} className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Progres Pengerjaan
            </label>
            <span className="text-xs font-bold text-cyan-400 tabular-nums">{progress}%</span>
          </div>
          <input
            id={`prog-${order.id}`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={progress}
            disabled={status !== "PROCESSING" && status !== "PAID"}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="w-full accent-cyan-400 disabled:opacity-40"
          />
        </div>

        <button
          type="button"
          onClick={handleSaveStatus}
          disabled={isPending || !hasStatusChanges}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold px-5 py-2.5 text-sm transition-colors shrink-0"
        >
          {isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Simpan Status
        </button>
      </div>
    </article>
  );
}

export default function AdminOrdersClient({
  orders,
  boosters,
  adminEmail,
  initialQuery,
  activeStatus,
  page,
  totalPages,
  totalFiltered,
  totalAll,
  statusCounts,
}: {
  orders: AdminOrderRow[];
  boosters: AdminBoosterOption[];
  adminEmail: string;
  initialQuery: string;
  activeStatus: string;
  page: number;
  totalPages: number;
  totalFiltered: number;
  totalAll: number;
  statusCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [showBoosterForm, setShowBoosterForm] = useState(false);
  const [boosterName, setBoosterName] = useState("");
  const [boosterSpecialty, setBoosterSpecialty] = useState("");
  const [isSavingBooster, startBoosterTransition] = useTransition();

  const navigateWithParams = (next: { q?: string; status?: string; page?: number }) => {
    const params = new URLSearchParams();
    const q = next.q !== undefined ? next.q : initialQuery;
    const st = next.status !== undefined ? next.status : activeStatus;
    const pg = next.page !== undefined ? next.page : 1;
    if (q.trim()) params.set("q", q.trim());
    if (st && st !== "ALL") params.set("status", st);
    if (pg > 1) params.set("page", String(pg));
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithParams({ q: searchInput, page: 1 });
  };

  const handleAddBooster = (e: React.FormEvent) => {
    e.preventDefault();
    startBoosterTransition(async () => {
      const res = await upsertBoosterAdmin({
        name: boosterName,
        specialty: boosterSpecialty,
        isActive: true,
      });
      if (res.success) {
        toast.success(`Booster ${boosterName} ditambahkan`);
        setBoosterName("");
        setBoosterSpecialty("");
        setShowBoosterForm(false);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <AdminNav adminEmail={adminEmail} />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Panel Operasional Booster</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Manajemen Pesanan Masuk</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowBoosterForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200 self-start sm:self-auto"
          >
            <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
            Tambah Booster ({boosters.length})
          </button>
        </div>

        {/* Quick Add Booster Panel */}
        {showBoosterForm && (
          <form
            onSubmit={handleAddBooster}
            className="rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
          >
            <div className="flex-1">
              <label htmlFor="new-booster-name" className="block text-xs font-semibold text-slate-300 mb-1">
                Nama Booster *
              </label>
              <input
                id="new-booster-name"
                type="text"
                required
                value={boosterName}
                onChange={(e) => setBoosterName(e.target.value)}
                placeholder="Contoh: Booster A"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="new-booster-spec" className="block text-xs font-semibold text-slate-300 mb-1">
                Spesialisasi (Opsional)
              </label>
              <input
                id="new-booster-spec"
                type="text"
                value={boosterSpecialty}
                onChange={(e) => setBoosterSpecialty(e.target.value)}
                placeholder="Contoh: Endgame ToA / Eksplorasi"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={isSavingBooster}
              className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 text-sm"
            >
              Simpan
            </button>
          </form>
        )}

        {/* Server-Side Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari UUID Invoice, Nomor WhatsApp, Email Game, atau Email Google..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-5 py-2.5 text-sm"
          >
            Cari
          </button>
          {initialQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                navigateWithParams({ q: "", page: 1 });
              }}
              className="rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-300"
            >
              Reset
            </button>
          )}
        </form>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(["ALL", "PAID", "PROCESSING", "PENDING", "COMPLETED", "EXPIRED", "FAILED"] as const).map((tab) => {
            const count = tab === "ALL" ? totalAll : statusCounts[tab] || 0;
            const active = activeStatus === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => navigateWithParams({ status: tab, page: 1 })}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold border transition-colors flex items-center gap-2 ${
                  active
                    ? "bg-cyan-500 text-slate-950 border-cyan-400"
                    : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800"
                }`}
              >
                <span>{tab === "ALL" ? "Semua" : tab}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${active ? "bg-slate-950/20" : "bg-slate-800"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Orders List */}
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 py-16 text-center text-sm text-slate-400">
            Tidak ada pesanan yang cocok dengan filter pencarian ini.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCardEditor
                key={`${order.id}-${order.status}-${order.progress}-${order.proofImageUrl ?? ""}-${order.assignedBoosterId ?? ""}`}
                order={order}
                boosters={boosters}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400">
          <span>
            Halaman {page} dari {totalPages} · Total hasil: {totalFiltered} pesanan
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => navigateWithParams({ page: page - 1 })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 px-3 py-1.5 text-slate-200 font-semibold"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => navigateWithParams({ page: page + 1 })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 px-3 py-1.5 text-slate-200 font-semibold"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
