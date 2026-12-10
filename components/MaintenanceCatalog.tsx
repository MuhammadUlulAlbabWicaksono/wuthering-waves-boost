"use client";

import { useEffect, useMemo } from "react";
import { Calendar, Check, Minus, Plus, RotateCcw, Sparkles } from "lucide-react";
import { useStickyState } from "@/hooks/useStickyState";
import {
  MAINTENANCE_ADDONS,
  MAINTENANCE_PACKAGES,
  calculateMaintenanceBreakdown,
  getEffectivePrice,
  sanitizeMaintenanceConfig,
  type MaintenanceAddonId,
  type MaintenancePackageId,
  type PriceOverrideMap,
} from "@/lib/pricing";

export interface MaintenanceProduct {
  name: string;
  price: number;
  category: string;
  details: Record<string, unknown>;
}

interface StoredMaintenanceState {
  packageId: MaintenancePackageId | "";
  addonIds: MaintenanceAddonId[];
  quantity: number;
  serverTimeNote: string;
}

const DEFAULT_STATE: StoredMaintenanceState = {
  packageId: "",
  addonIds: [],
  quantity: 1,
  serverTimeNote: "",
};

const serializeMaintenance = (v: StoredMaintenanceState) => JSON.stringify(v);
const deserializeMaintenance = (s: string): StoredMaintenanceState => ({
  ...DEFAULT_STATE,
  ...(JSON.parse(s) as Partial<StoredMaintenanceState>),
});

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

export default function MaintenanceCatalog({
  onProductChange,
  priceOverrides,
}: {
  onProductChange: (p: MaintenanceProduct | null) => void;
  priceOverrides?: PriceOverrideMap;
}) {
  const [state, setState] = useStickyState<StoredMaintenanceState>(
    DEFAULT_STATE,
    "joki_maintenance_config_v1",
    serializeMaintenance,
    deserializeMaintenance,
  );

  const sanitized = useMemo(() => {
    if (!state.packageId) return null;
    return sanitizeMaintenanceConfig(state);
  }, [state]);

  const breakdown = useMemo(() => {
    if (!sanitized) return null;
    return calculateMaintenanceBreakdown(sanitized, priceOverrides);
  }, [sanitized, priceOverrides]);

  const selectedPkg = useMemo(
    () => MAINTENANCE_PACKAGES.find((p) => p.id === sanitized?.packageId) ?? null,
    [sanitized],
  );

  useEffect(() => {
    if (!sanitized || !breakdown || !selectedPkg) {
      onProductChange(null);
      return;
    }
    const addonSuffix =
      sanitized.addonIds.length > 0 ? ` + ${sanitized.addonIds.length} Add-on` : "";
    const qtySuffix = sanitized.quantity > 1 ? ` ×${sanitized.quantity}` : "";

    onProductChange({
      name: `${selectedPkg.name}${qtySuffix}${addonSuffix}`,
      price: breakdown.total,
      category: "Maintenance",
      details: {
        ...sanitized,
      },
    });
  }, [sanitized, breakdown, selectedPkg, onProductChange]);

  const toggleAddon = (id: MaintenanceAddonId) => {
    setState((prev) => ({
      ...prev,
      addonIds: prev.addonIds.includes(id)
        ? prev.addonIds.filter((a) => a !== id)
        : [...prev.addonIds, id],
    }));
  };

  const adjustQuantity = (delta: number) => {
    setState((prev) => ({
      ...prev,
      quantity: Math.min(12, Math.max(1, (prev.quantity || 1) + delta)),
    }));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
      {/* Header & Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Calendar className="h-5 w-5 text-cyan-400" />
            Paket Maintenance Akun
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Pilih durasi rawat akun rutin agar Daily Activity, Waveplate, dan misi mingguan tidak pernah terlewat.
          </p>
        </div>
        {state.packageId && (
          <button
            type="button"
            onClick={() => setState(DEFAULT_STATE)}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Pilihan
          </button>
        )}
      </div>

      {/* Package Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {MAINTENANCE_PACKAGES.map((pkg) => {
          const isSelected = state.packageId === pkg.id;
          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => setState((prev) => ({ ...prev, packageId: pkg.id }))}
              className={`text-left rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 ${
                isSelected
                  ? "border-cyan-400 bg-cyan-950/30 shadow-[0_0_20px_rgba(6,182,212,0.18)]"
                  : "border-slate-700/60 bg-slate-900/60 hover:border-slate-500 hover:bg-slate-800/60"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-2">
                      {pkg.durationDays} Hari
                    </span>
                    <h4 className="text-base font-bold text-white leading-snug">{pkg.name}</h4>
                  </div>
                  <div
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? "border-cyan-400 bg-cyan-400 text-slate-950"
                        : "border-slate-600"
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </div>
                </div>
                <p className="text-xs text-slate-400 mb-4 leading-relaxed">{pkg.description}</p>
                <ul className="space-y-1.5 mb-5">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-slate-300">
                      <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-3 border-t border-white/10 flex items-baseline justify-between">
                <span className="text-[11px] text-slate-400">Mulai dari</span>
                <span className="text-lg font-extrabold text-amber-400 tabular-nums">
                  {formatRupiah(getEffectivePrice(`maintenance.${pkg.id}`, pkg.price, priceOverrides))}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quantity + Add-ons (aktif ketika paket dipilih) */}
      {selectedPkg && breakdown && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
          {/* Durasi / Kuantitas & Catatan */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-700/60 bg-slate-900/60 p-5 space-y-4">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                Jumlah Paket ({selectedPkg.durationDays * breakdown.quantity} Hari Total)
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Kurangi jumlah paket"
                  onClick={() => adjustQuantity(-1)}
                  disabled={breakdown.quantity <= 1}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-40 transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[3rem] text-center text-lg font-extrabold text-white tabular-nums">
                  {breakdown.quantity}
                </span>
                <button
                  type="button"
                  aria-label="Tambah jumlah paket"
                  onClick={() => adjustQuantity(1)}
                  disabled={breakdown.quantity >= 12}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-40 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <span className="ml-auto text-sm font-bold text-cyan-300 tabular-nums">
                  {formatRupiah(breakdown.packageSubtotal)}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="maint-schedule-note"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Catatan Target Material / Jam Main <span className="text-slate-500 font-normal">(Opsional)</span>
              </label>
              <input
                id="maint-schedule-note"
                type="text"
                maxLength={200}
                value={state.serverTimeNote}
                onChange={(e) => setState((prev) => ({ ...prev, serverTimeNote: e.target.value }))}
                placeholder="Contoh: Fokus farming material Jinhsi, jangan login jam 20:00–22:00"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Add-ons */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-700/60 bg-slate-900/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-400" />
                Add-on Opsional
              </span>
              <span className="text-xs font-bold text-cyan-300 tabular-nums">
                {breakdown.addonsTotal > 0 ? `+${formatRupiah(breakdown.addonsTotal)}` : "—"}
              </span>
            </div>

            <div className="space-y-2">
              {MAINTENANCE_ADDONS.map((addon) => {
                const checked = state.addonIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    htmlFor={`maint-addon-${addon.id}`}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      checked
                        ? "border-blue-500/50 bg-blue-600/15 text-white"
                        : "border-white/5 bg-white/[0.02] text-slate-300 hover:border-white/15 hover:bg-white/5"
                    }`}
                  >
                    <input
                      id={`maint-addon-${addon.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon.id)}
                      className="sr-only"
                    />
                    <span className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked ? "border-blue-500 bg-blue-600" : "border-slate-500"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium leading-tight">{addon.name}</span>
                        <span className="block text-[11px] text-slate-400 mt-0.5">{addon.description}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-bold text-amber-400 tabular-nums">
                      +{formatRupiah(getEffectivePrice(`maintenance.addon.${addon.id}`, addon.price, priceOverrides))}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
