"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import toast from "react-hot-toast";
import {
  Check,
  ExternalLink,
  ImageIcon,
  Lock,
  LogIn,
  LogOut,
  Swords,
} from "lucide-react";
import { updateAssignedOrderByBooster } from "@/app/actions/booster";

export interface BoosterOrderItemSummary {
  label: string;
  detail?: string;
}

export interface BoosterAssignedOrderRow {
  id: string;
  status: string;
  progress: number;
  loginMethod: string;
  gameEmail: string;
  gameServer: string;
  customerNote: string | null;
  proofImageUrl: string | null;
  createdAtIso: string;
  services: BoosterOrderItemSummary[];
}

type OrderDraft = {
  status: "PROCESSING" | "COMPLETED";
  progress: number;
  proofImageUrl: string;
};

export function BoosterUnauthorizedView({
  mode,
  signedInEmail,
  currentRole,
}: {
  mode: "unauthenticated" | "not_linked";
  signedInEmail?: string | null;
  currentRole?: string | null;
}) {
  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-28 pb-16 flex items-center justify-center text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
          <Lock className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
            Portal Booster Apiao Boost
          </p>
          <h1 className="text-xl font-bold text-white">
            {mode === "unauthenticated"
              ? "Akses Khusus Booster Apiao Boost"
              : "Akun Belum Tertaut ke Profil Booster"}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {mode === "unauthenticated"
              ? "Masuk dengan akun Google Booster resmi Anda untuk melihat daftar tugas pengerjaan dan memperbarui progres pesanan."
              : `Akun Google Anda (${signedInEmail || "-"}, role: ${currentRole || "CUSTOMER"}) belum ditautkan ke profil Booster aktif. Hubungi Admin Apiao Boost untuk mengaktifkan akses di menu Pengguna & Role.`}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {mode === "unauthenticated" ? (
            <button
              type="button"
              onClick={() => signIn("google", { callbackUrl: "/booster" })}
              className="w-full rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold py-3 px-4 text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md"
            >
              <LogIn className="h-4 w-4" />
              Masuk dengan Google Booster
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/booster" })}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Ganti Akun Google
            </button>
          )}
          <Link
            href="/"
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800 text-slate-300 font-semibold py-2.5 px-4 text-xs transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function BoosterPortalClient({
  boosterName,
  specialty,
  userEmail,
  orders,
}: {
  boosterName: string;
  specialty: string | null;
  userEmail: string;
  orders: BoosterAssignedOrderRow[];
}) {
  const [filter, setFilter] = useState<"ACTIVE" | "COMPLETED" | "ALL">("ACTIVE");
  const [drafts, setDrafts] = useState<Record<string, OrderDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === "ACTIVE") return o.status === "PAID" || o.status === "PROCESSING";
      if (filter === "COMPLETED") return o.status === "COMPLETED";
      return true;
    });
  }, [orders, filter]);

  const activeCount = useMemo(
    () => orders.filter((o) => o.status === "PAID" || o.status === "PROCESSING").length,
    [orders],
  );
  const completedCount = useMemo(
    () => orders.filter((o) => o.status === "COMPLETED").length,
    [orders],
  );

  const getDraft = (o: BoosterAssignedOrderRow): OrderDraft => {
    return (
      drafts[o.id] ?? {
        status: o.status === "COMPLETED" ? "COMPLETED" : "PROCESSING",
        progress: o.status === "COMPLETED" ? 100 : o.progress,
        proofImageUrl: o.proofImageUrl ?? "",
      }
    );
  };

  const updateDraft = (o: BoosterAssignedOrderRow, patch: Partial<OrderDraft>) => {
    const current = getDraft(o);
    const next = { ...current, ...patch };
    if (next.status === "COMPLETED") {
      next.progress = 100;
    }
    setDrafts((prev) => ({ ...prev, [o.id]: next }));
  };

  const handleSave = async (o: BoosterAssignedOrderRow) => {
    const draft = getDraft(o);
    setSavingId(o.id);
    try {
      const res = await updateAssignedOrderByBooster({
        orderId: o.id,
        status: draft.status,
        progress: draft.progress,
        proofImageUrl: draft.proofImageUrl.trim() || null,
      });
      if (res.success) {
        toast.success(res.message || "Progres pesanan diperbarui.");
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[o.id];
          return next;
        });
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Gagal memperbarui progres pesanan.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-24 pb-16 sm:px-6 lg:px-8 text-white">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header Portal Booster */}
        <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/90 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
              <Swords className="h-4 w-4" />
              Workspace Booster Apiao Boost
            </span>
            <h1 className="text-2xl font-bold text-white">Halo, {boosterName}</h1>
            <p className="text-xs text-slate-400">
              Akun: {userEmail}
              {specialty ? ` · Spesialisasi: ${specialty}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-center">
              <span className="block text-lg font-extrabold text-amber-300 tabular-nums">
                {activeCount}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Tugas Aktif
              </span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-center">
              <span className="block text-lg font-extrabold text-emerald-300 tabular-nums">
                {completedCount}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Selesai
              </span>
            </div>
          </div>
        </div>

        {/* Filter Tab */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["ACTIVE", `Tugas Aktif (${activeCount})`],
              ["COMPLETED", `Selesai (${completedCount})`],
              ["ALL", `Semua (${orders.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                filter === key
                  ? "bg-emerald-500 text-slate-950"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Daftar Tugas Booster */}
        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 py-16 text-center text-xs text-slate-400">
            Belum ada pesanan yang ditugaskan pada tab ini.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((o) => {
              const draft = getDraft(o);
              return (
                <article
                  key={o.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                          {o.status} · {o.status === "COMPLETED" ? 100 : o.progress}%
                        </span>
                        <span className="text-xs text-slate-400">
                          Server <strong className="text-white">{o.gameServer || "-"}</strong> ·{" "}
                          {new Date(o.createdAtIso).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-slate-400 mt-1 break-all">{o.id}</p>
                    </div>

                    <Link
                      href={`/invoice/${o.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 self-start sm:self-auto"
                    >
                      Lihat Rincian Invoice
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {/* Info Akun Game & Target Layanan (Tanpa Membocorkan Harga/Omzet maupun Nomor WA Pribadi Pelanggan) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Akses Akun Game
                      </p>
                      <p className="text-slate-200">
                        Login: <strong>{o.loginMethod || "Kuro Games"}</strong>
                      </p>
                      <p className="text-slate-200 break-all">
                        Email Game: <strong className="font-mono text-cyan-300">{o.gameEmail}</strong>
                      </p>
                      {o.customerNote && (
                        <p className="text-amber-200 pt-1 border-t border-slate-800/80">
                          Catatan Pelanggan: {o.customerNote}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Target Pengerjaan
                      </p>
                      <ul className="space-y-1 text-slate-200">
                        {o.services.map((s, idx) => (
                          <li key={idx} className="leading-snug">
                            • <strong>{s.label}</strong>
                            {s.detail ? <span className="text-slate-400"> — {s.detail}</span> : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Kontrol Update Progres & Bukti HTTPS */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <label
                          htmlFor={`booster-status-${o.id}`}
                          className="block text-[11px] font-semibold text-slate-400 mb-1"
                        >
                          Status Pengerjaan
                        </label>
                        <select
                          id={`booster-status-${o.id}`}
                          value={draft.status}
                          onChange={(e) =>
                            updateDraft(o, {
                              status: e.target.value as "PROCESSING" | "COMPLETED",
                            })
                          }
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                        >
                          <option value="PROCESSING">PROCESSING (Sedang Dikerjakan)</option>
                          <option value="COMPLETED">COMPLETED (Selesai 100%)</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`booster-progress-${o.id}`}
                          className="block text-[11px] font-semibold text-slate-400 mb-1"
                        >
                          Progres ({draft.progress}%)
                        </label>
                        <input
                          id={`booster-progress-${o.id}`}
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          disabled={draft.status === "COMPLETED"}
                          value={draft.progress}
                          onChange={(e) => updateDraft(o, { progress: Number(e.target.value) })}
                          className="w-full accent-emerald-400"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`booster-proof-${o.id}`}
                          className="block text-[11px] font-semibold text-slate-400 mb-1"
                        >
                          <span className="inline-flex items-center gap-1">
                            <ImageIcon className="h-3.5 w-3.5" />
                            URL Screenshot Bukti (https://)
                          </span>
                        </label>
                        <input
                          id={`booster-proof-${o.id}`}
                          type="url"
                          value={draft.proofImageUrl}
                          onChange={(e) => updateDraft(o, { proofImageUrl: e.target.value })}
                          placeholder="https://i.imgur.com/..."
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={savingId === o.id}
                        onClick={() => handleSave(o)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-4 py-2 text-xs transition-colors"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {savingId === o.id ? "Menyimpan..." : "Simpan Progres & Bukti"}
                      </button>
                    </div>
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
