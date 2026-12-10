"use client";

import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import { Check, DollarSign, RotateCcw, Search } from "lucide-react";
import AdminNav from "@/components/admin/AdminNav";
import {
  updateQuestPriceOverrideAdmin,
  updateServicePriceConfigAdmin,
} from "@/app/actions/pricing-admin";

export interface AdminServicePriceRow {
  key: string;
  label: string;
  category: "BUILD" | "ENDGAME" | "MAINTENANCE";
  defaultPrice: number;
  currentPrice: number;
  isOverridden: boolean;
}

export interface AdminQuestPriceRow {
  id: string;
  name: string;
  region: string;
  categoryName: string;
  flatPrice: number;
  priceOverride: number | null;
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

function ServicePriceItem({ row }: { row: AdminServicePriceRow }) {
  const [val, setVal] = useState(String(row.currentPrice));
  const [isPending, startTransition] = useTransition();

  const handleSave = () => {
    startTransition(async () => {
      const res = await updateServicePriceConfigAdmin({
        key: row.key,
        price: Number(val),
      });
      if (res.success) toast.success(res.message || "Tersimpan");
      else toast.error(res.message);
    });
  };

  const handleReset = () => {
    startTransition(async () => {
      const res = await updateServicePriceConfigAdmin({ key: row.key, price: null });
      if (res.success) {
        setVal(String(row.defaultPrice));
        toast.success("Harga direset ke default SSOT");
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-b border-slate-800/80 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{row.label}</p>
        <p className="text-[11px] text-slate-400">
          Key: <code className="text-slate-300">{row.key}</code> · Default: {formatRupiah(row.defaultPrice)}
          {row.isOverridden && <span className="ml-2 text-amber-400 font-semibold">(Override Aktif)</span>}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <input
          type="number"
          min={0}
          step={1000}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="w-32 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-white tabular-nums focus:outline-none focus:border-cyan-500"
        />
        <button
          type="button"
          disabled={isPending}
          onClick={handleSave}
          className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold px-3 py-1.5 text-xs"
        >
          <Check className="h-3.5 w-3.5" />
          Simpan
        </button>
        {row.isOverridden && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleReset}
            title="Reset ke default"
            className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

function QuestPriceItem({ row }: { row: AdminQuestPriceRow }) {
  const effective = row.priceOverride ?? row.flatPrice;
  const [val, setVal] = useState(String(effective));
  const [isPending, startTransition] = useTransition();

  const handleSave = () => {
    startTransition(async () => {
      const res = await updateQuestPriceOverrideAdmin({
        questId: row.id,
        priceOverride: Number(val),
      });
      if (res.success) toast.success(res.message || "Harga quest diperbarui");
      else toast.error(res.message);
    });
  };

  const handleReset = () => {
    startTransition(async () => {
      const res = await updateQuestPriceOverrideAdmin({ questId: row.id, priceOverride: null });
      if (res.success) {
        setVal(String(row.flatPrice));
        toast.success(res.message || "Override direset");
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5 border-b border-slate-800/80 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white truncate">{row.name}</p>
        <p className="text-[11px] text-slate-400 truncate">
          {row.categoryName} · Base: {formatRupiah(row.flatPrice)}
          {row.priceOverride !== null && (
            <span className="ml-2 text-amber-400 font-semibold">(Override: {formatRupiah(row.priceOverride)})</span>
          )}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <input
          type="number"
          min={0}
          step={1000}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="w-28 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white tabular-nums focus:outline-none focus:border-cyan-500"
        />
        <button
          type="button"
          disabled={isPending}
          onClick={handleSave}
          className="rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold px-3 py-1.5 text-xs"
        >
          Simpan
        </button>
        {row.priceOverride !== null && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleReset}
            title="Reset override"
            className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function AdminPricingClient({
  servicePrices,
  quests,
  adminEmail,
}: {
  servicePrices: AdminServicePriceRow[];
  quests: AdminQuestPriceRow[];
  adminEmail: string;
}) {
  const [questSearch, setQuestSearch] = useState("");
  const [serviceTab, setServiceTab] = useState<"BUILD" | "ENDGAME" | "MAINTENANCE">("BUILD");

  const filteredServices = servicePrices.filter((s) => s.category === serviceTab);
  const filteredQuests = questSearch.trim()
    ? quests.filter(
        (q) =>
          q.name.toLowerCase().includes(questSearch.toLowerCase()) ||
          q.categoryName.toLowerCase().includes(questSearch.toLowerCase()),
      )
    : quests.slice(0, 40);

  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <AdminNav adminEmail={adminEmail} />

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Dynamic Pricing CMS</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1 flex items-center gap-2">
            <DollarSign className="h-7 w-7 text-cyan-400" />
            Editor Harga Layanan &amp; Quest
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Perubahan langsung berlaku di halaman katalog dan perhitungan server-side checkout (tanpa perlu edit kode).
          </p>
        </div>

        {/* Non-Quest ServicePriceConfig */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Harga Layanan Non-Quest (ServicePriceConfig)
            </h2>
            <div className="flex gap-1.5">
              {(["BUILD", "ENDGAME", "MAINTENANCE"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setServiceTab(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold border ${
                    serviceTab === cat
                      ? "bg-cyan-500 text-slate-950 border-cyan-400"
                      : "bg-slate-800 text-slate-300 border-slate-700"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            {filteredServices.map((row) => (
              <ServicePriceItem key={row.key} row={row} />
            ))}
          </div>
        </section>

        {/* Quest.priceOverride */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Override Harga Quest / Area Map ({quests.length} total)
            </h2>
            <div className="relative sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={questSearch}
                onChange={(e) => setQuestSearch(e.target.value)}
                placeholder="Cari nama quest atau region..."
                className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            {filteredQuests.slice(0, 60).map((q) => (
              <QuestPriceItem key={q.id} row={q} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
