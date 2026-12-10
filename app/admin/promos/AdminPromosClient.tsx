"use client";

import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import AdminNav from "@/components/admin/AdminNav";
import { Plus, Tag, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import {
  deletePromoCodeAdmin,
  togglePromoCodeAdmin,
  upsertPromoCodeAdmin,
} from "@/app/actions/promo";

export interface AdminPromoRow {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  maxUses: number | null;
  usedCount: number;
  validUntilIso: string | null;
  isActive: boolean;
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

export default function AdminPromosClient({
  promos,
  adminEmail,
}: {
  promos: AdminPromoRow[];
  adminEmail: string;
}) {
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState("10");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await upsertPromoCodeAdmin({
        code,
        description,
        discountType,
        discountValue: Number(discountValue),
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        minOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
        maxUses: maxUses ? Number(maxUses) : null,
        validUntil: validUntil || null,
        isActive: true,
      });
      if (res.success) {
        toast.success(res.message || "Promo berhasil ditambahkan");
        setCode("");
        setDescription("");
        setMaxDiscount("");
        setMaxUses("");
        setValidUntil("");
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleToggle = (promo: AdminPromoRow) => {
    startTransition(async () => {
      const res = await togglePromoCodeAdmin(promo.id, !promo.isActive);
      if (res.success) {
        toast.success(`Kode ${promo.code} ${!promo.isActive ? "diaktifkan" : "dinonaktifkan"}`);
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleDelete = (promo: AdminPromoRow) => {
    startTransition(async () => {
      const res = await deletePromoCodeAdmin(promo.id);
      if (res.success) {
        toast.success(res.message || "Promo dihapus");
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <AdminNav adminEmail={adminEmail} />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
              <Tag className="h-6 w-6 text-cyan-400" />
              Manajemen Kode Promo
            </h1>
          </div>
        </div>

        {/* Form Tambah Promo */}
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4"
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" />
            Buat Kode Promo Baru
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="promo-code" className="block text-xs font-semibold text-slate-300 mb-1">
                Kode Promo *
              </label>
              <input
                id="promo-code"
                type="text"
                required
                placeholder="WUWA10"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white font-mono uppercase focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="promo-type" className="block text-xs font-semibold text-slate-300 mb-1">
                Tipe Diskon
              </label>
              <select
                id="promo-type"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED")}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="PERCENT">Persentase (%)</option>
                <option value="FIXED">Potongan Tetap (Rp)</option>
              </select>
            </div>

            <div>
              <label htmlFor="promo-val" className="block text-xs font-semibold text-slate-300 mb-1">
                Nilai Diskon ({discountType === "PERCENT" ? "%" : "Rp"}) *
              </label>
              <input
                id="promo-val"
                type="number"
                required
                min={1}
                max={discountType === "PERCENT" ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="promo-max-disc" className="block text-xs font-semibold text-slate-300 mb-1">
                Maks. Potongan (Rp, opsional)
              </label>
              <input
                id="promo-max-disc"
                type="number"
                min={0}
                placeholder="Contoh: 25000"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="promo-min-order" className="block text-xs font-semibold text-slate-300 mb-1">
                Min. Belanja (Rp)
              </label>
              <input
                id="promo-min-order"
                type="number"
                min={0}
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="promo-max-uses" className="block text-xs font-semibold text-slate-300 mb-1">
                Kuota (kosong = unlimited)
              </label>
              <input
                id="promo-max-uses"
                type="number"
                min={1}
                placeholder="Unlimited"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="promo-until" className="block text-xs font-semibold text-slate-300 mb-1">
                Berlaku Hingga (opsional)
              </label>
              <input
                id="promo-until"
                type="datetime-local"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-end">
            <div className="flex-1">
              <label htmlFor="promo-desc" className="block text-xs font-semibold text-slate-300 mb-1">
                Keterangan Singkat (Opsional)
              </label>
              <input
                id="promo-desc"
                type="text"
                maxLength={200}
                placeholder="Contoh: Diskon Patch Baru 10% maks Rp 25.000"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold px-6 py-2.5 text-sm transition-colors shrink-0"
            >
              Simpan Kode Promo
            </button>
          </div>
        </form>

        {/* Daftar Promo */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Daftar Kode Promo ({promos.length})
          </h2>

          {promos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 py-12 text-center text-sm text-slate-400">
              Belum ada kode promo. Buat kode promo pertama di atas.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {promos.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-extrabold text-white">{p.code}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                          p.isActive
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            : "bg-slate-800 text-slate-400 border-slate-700"
                        }`}
                      >
                        {p.isActive ? "AKTIF" : "NONAKTIF"}
                      </span>
                      <span className="rounded-md bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 text-xs font-bold text-cyan-300">
                        {p.discountType === "PERCENT"
                          ? `${p.discountValue}%${p.maxDiscount ? ` (maks ${formatRupiah(p.maxDiscount)})` : ""}`
                          : formatRupiah(p.discountValue)}
                      </span>
                    </div>
                    {p.description && <p className="text-xs text-slate-300">{p.description}</p>}
                    <p className="text-[11px] text-slate-400">
                      Min. order: {formatRupiah(p.minOrderAmount)} · Terpakai: {p.usedCount}
                      {p.maxUses !== null ? `/${p.maxUses}` : " (unlimited)"}
                      {p.validUntilIso
                        ? ` · Berakhir: ${new Date(p.validUntilIso).toLocaleString("id-ID")}`
                        : " · Tanpa batas waktu"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggle(p)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors"
                    >
                      {p.isActive ? (
                        <ToggleRight className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="h-4 w-4 text-slate-400" />
                      )}
                      {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      aria-label={`Hapus promo ${p.code}`}
                      onClick={() => handleDelete(p)}
                      className="p-2 rounded-lg border border-red-900/50 bg-red-950/30 text-red-400 hover:bg-red-950/60 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
