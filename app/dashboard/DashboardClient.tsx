"use client";

import { useState, useCallback, useMemo, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Star, ShoppingBag, User, ShoppingCart, AlertTriangle, X, Plus, LogIn } from "lucide-react";
import toast from "react-hot-toast";
import QuestCatalogUI, { type DbQuestCategoryRecord } from "@/components/QuestCatalogUI";
import BuildCatalog, { type BuildProduct, type ResonatorOption } from "@/components/BuildCatalog";
import MaintenanceCatalog, { type MaintenanceProduct } from "@/components/MaintenanceCatalog";
import CartDrawer from "@/components/CartDrawer";
import CheckoutAuthGateModal from "@/components/CheckoutAuthGateModal";
import CheckoutFormSection from "@/components/CheckoutFormSection";
import { AtmosphericBackdrop } from "@/components/brand/OriginalVisuals";
import { useCart } from "@/context/CartContext";
import { useStickyState, clearStickyKeys } from "@/hooks/useStickyState";
import { processCheckout, type CheckoutPayload } from "@/app/actions/checkout";
import { validatePromoCodePreview } from "@/app/actions/promo";
import { type PaymentMethod, type PriceOverrideMap } from "@/lib/pricing";
import { formatRupiah } from "@/lib/format";

export interface DashboardStatsDTO {
  totalCompletedOrders: number;
  completedThisMonth: number;
  avgRating: number | null;
  ratingCount: number;
}

/* ─────────────────────────────────────
   TYPES & DATA
   ───────────────────────────────────── */

export interface SelectedProduct {
  name: string;
  price: number;
  category: string;
  details?: Record<string, unknown>;
}

const categories = ["Eksplorasi Map", "Quest", "Maintenance", "Build Karakter", "End-Game"] as const;
type Category = (typeof categories)[number];

/** Slug yang dipakai di URL (?tab=...). Harus sama dengan href di Navbar. */
const CATEGORY_SLUG: Record<Category, string> = {
  "Eksplorasi Map": "eksplorasi",
  Quest: "quest",
  Maintenance: "maintenance",
  "Build Karakter": "build",
  "End-Game": "endgame",
};

function categoryFromSlug(slug: string | null): Category {
  const s = slug?.toLowerCase().replace(/-/g, "");
  return categories.find((c) => CATEGORY_SLUG[c] === s) ?? "Eksplorasi Map";
}

const questTypes = ["Main Quest", "Exploration Quest", "Companion Quest", "Side Quest"] as const;

const QUEST_STORAGE_PREFIX_BY_TYPE: Record<string, string> = {
  "Main Quest": "mainQuest",
  "Exploration Quest": "explorationQuest",
  "Companion Quest": "companionQuest",
  "Side Quest": "sideQuest",
};

/* ─────────────────────────────────────
   SUB-COMPONENTS
   ───────────────────────────────────── */

function SidebarProfile({ stats }: { stats: DashboardStatsDTO }) {
  const ratingText =
    stats.avgRating !== null && stats.ratingCount > 0 ? stats.avgRating.toFixed(1) : "Baru";
  const satisfactionText =
    stats.avgRating !== null && stats.ratingCount > 0
      ? `${((stats.avgRating / 5) * 100).toFixed(1)}% (${stats.ratingCount} ulasan)`
      : "Belum ada ulasan";

  return (
    <aside className="lg:col-span-3">
      <div className="rounded-2xl border border-white/[0.08] bg-[#11151E]/95 text-[#F4F2EC] p-6 sticky top-24">
        <div className="flex flex-col items-center gap-3.5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E5B95C]/30 bg-[#E5B95C]/10 text-[#E5B95C]">
            <User className="h-8 w-8" />
          </div>
          <div className="text-center">
            <h2 className="text-base font-bold text-[#F4F2EC]">Apiao Boost Team</h2>
            <p className="mt-0.5 text-xs text-[#9CA6BA]">Tim Booster Profesional</p>
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-[#E5B95C] text-[#E5B95C]" />
            ))}
            <span className="ml-1 text-xs font-semibold text-[#F4F2EC] tabular-nums">{ratingText}</span>
          </div>
        </div>
        <div className="my-5 h-px bg-white/[0.08]" />
        <div className="space-y-3.5">
          <StatRow label="Pesanan Selesai" value={stats.totalCompletedOrders.toLocaleString("id-ID")} />
          <StatRow label="Selesai Bulan Ini" value={stats.completedThisMonth.toLocaleString("id-ID")} />
          <StatRow label="Rating Pelanggan" value={satisfactionText} />
          <StatRow label="Keamanan Akun" value="100% Manual" />
        </div>
      </div>
    </aside>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-[#9CA6BA]">{label}</span>
      <span className="text-xs font-semibold text-[#F4F2EC] tabular-nums text-right">{value}</span>
    </div>
  );
}

function CategoryTabs({ active, onChange }: { active: Category; onChange: (c: Category) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((cat) => (
        <button
          key={cat}
          type="button"
          onClick={() => onChange(cat)}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold border transition-all duration-150 cursor-pointer flex items-center gap-2 ${
            active === cat
              ? "bg-[#E5B95C] text-[#090B10] border-[#E5B95C] font-bold"
              : "bg-[#090B10] border-white/[0.08] text-[#9CA6BA] hover:bg-[#181E2B] hover:text-[#F4F2EC]"
          }`}
        >
          <span>{cat}</span>
        </button>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────
   MAIN PAGE
   ───────────────────────────────────── */

function DashboardContent({
  dbCategories,
  dbCharacters,
  priceOverrides,
  stats,
}: {
  dbCategories: DbQuestCategoryRecord[];
  dbCharacters: ResonatorOption[];
  priceOverrides: PriceOverrideMap;
  stats: DashboardStatsDTO;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { status: authStatus } = useSession();
  const { addItem, itemCount, setIsOpen: setCartOpen } = useCart();

  const tabParam = searchParams.get("tab");
  const [tabOverride, setTabOverride] = useState<{ baseParam: string | null; category: Category } | null>(null);
  const activeCategory = useMemo<Category>(() => {
    if (tabOverride && tabOverride.baseParam === tabParam) {
      return tabOverride.category;
    }
    return categoryFromSlug(tabParam);
  }, [tabOverride, tabParam]);
  const [buildProduct, setBuildProduct] = useState<BuildProduct | null>(null);
  const [maintenanceProduct, setMaintenanceProduct] = useState<MaintenanceProduct | null>(null);

  /* ── Promo Code State ── */
  const [promoInput, setPromoInput] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountAmount: number;
    subtotalAtCheck: number;
    description: string | null;
  } | null>(null);

  useEffect(() => {
    if (activeCategory === "End-Game") {
      router.replace("/dashboard/planner");
    }
  }, [activeCategory, router]);

  /* ── Quest State ── */
  const [selectedQuestType, setSelectedQuestType] = useStickyState<string>("", "joki_selectedQuestType");
  const [questSelectedIds, setQuestSelectedIds] = useState<string[]>([]);
  const [questTotal, setQuestTotal] = useState<number>(0);

  /* ── Eksplorasi State ── */
  const [explorationSelectedAreas, setExplorationSelectedAreas] = useState<string[]>([]);
  const [explorationTotal, setExplorationTotal] = useState<number>(0);

  /* ── Global Product State ── */
  const selectedProduct = useMemo<SelectedProduct | null>(() => {
    if (activeCategory === "Build Karakter") {
      return buildProduct as SelectedProduct | null;
    }

    if (activeCategory === "Maintenance") {
      return maintenanceProduct as SelectedProduct | null;
    }

    if (activeCategory === "Eksplorasi Map") {
      if (explorationTotal === 0) return null;
      const uniqueExplorationCount = Array.from(new Set(explorationSelectedAreas)).filter((id) => id.trim() !== "").length;
      return {
        name: `Eksplorasi (${uniqueExplorationCount} Area)`,
        price: explorationTotal,
        category: "Eksplorasi",
        details: { selectedAreas: explorationSelectedAreas },
      };
    }

    if (activeCategory === "Quest") {
      if (questTotal === 0) return null;
      const uniqueQuestCount = Array.from(new Set(questSelectedIds)).filter((id) => id.trim() !== "").length;
      return {
        name: `Joki ${selectedQuestType || "Quest"} (${uniqueQuestCount} Quest)`,
        price: questTotal,
        category: "Quest",
        details: { selectedIds: questSelectedIds },
      };
    }

    return null;
  }, [
    activeCategory,
    questTotal,
    explorationTotal,
    questSelectedIds,
    explorationSelectedAreas,
    selectedQuestType,
    buildProduct,
    maintenanceProduct,
  ]);

  const activePromoDiscount =
    selectedProduct && appliedPromo && appliedPromo.subtotalAtCheck === selectedProduct.price
      ? appliedPromo.discountAmount
      : 0;
  const activePromoCode = activePromoDiscount > 0 && appliedPromo ? appliedPromo.code : undefined;
  const finalPayablePrice = selectedProduct ? Math.max(0, selectedProduct.price - activePromoDiscount) : 0;

  const handleApplyPromo = async () => {
    if (!selectedProduct || selectedProduct.price <= 0) {
      toast.error("Pilih layanan terlebih dahulu sebelum menerapkan kode promo.");
      return;
    }
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed) {
      toast.error("Masukkan kode promo terlebih dahulu.");
      return;
    }
    setPromoLoading(true);
    try {
      const res = await validatePromoCodePreview(trimmed, selectedProduct.price);
      if (res.success) {
        setAppliedPromo({
          code: res.code,
          discountAmount: res.discountAmount,
          subtotalAtCheck: selectedProduct.price,
          description: res.description,
        });
        toast.success(`Kode ${res.code} diterapkan! Hemat ${formatRupiah(res.discountAmount)}`);
      } else {
        setAppliedPromo(null);
        toast.error(res.message);
      }
    } catch {
      toast.error("Gagal memvalidasi kode promo.");
    } finally {
      setPromoLoading(false);
    }
  };

  /* ── Form State ── */
  const [loginMethod, setLoginMethod] = useStickyState("Kuro Games", "joki_loginMethod");
  const [accountEmail, setAccountEmail] = useStickyState("", "joki_accountEmail");
  const [server, setServer] = useStickyState("", "joki_server");
  const [contactWhatsapp, setContactWhatsapp] = useStickyState("", "joki_contactWhatsapp");
  const [customerNote, setCustomerNote] = useStickyState("", "joki_customerNote");
  const [paymentMethod, setPaymentMethod] = useStickyState<PaymentMethod | "">("", "joki_paymentMethod");

  /* ── Modal State ── */
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isAuthGateOpen, setIsAuthGateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!isConfirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitLockRef.current) {
        setIsConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isConfirmOpen]);

  const isFormComplete = Boolean(
    selectedProduct && loginMethod && accountEmail.trim() && server && contactWhatsapp.trim() && paymentMethod,
  );

  const handleCategoryChange = (cat: Category) => {
    if (cat === "End-Game") {
      router.push("/dashboard/planner");
      return;
    }
    setTabOverride({ baseParam: tabParam, category: cat });
    const nextUrl = `${pathname}?tab=${CATEGORY_SLUG[cat]}`;
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextUrl);
    }
  };

  const handleAddToCart = () => {
    if (!selectedProduct || selectedProduct.price <= 0) {
      toast.error("Pilih layanan joki terlebih dahulu sebelum menambah ke keranjang.");
      return;
    }

    if (activeCategory === "Build Karakter") {
      const details = selectedProduct.details ?? {};
      if (!details.resonatorId) {
        toast.error("Pilih Resonator terlebih dahulu.");
        return;
      }
      addItem({
        kind: "CHARACTER_BUILD",
        label: selectedProduct.name,
        resonatorName: typeof details.resonator === "string" ? details.resonator : "Resonator",
        buildConfig: details,
        estimatedPrice: selectedProduct.price,
      });
      clearStickyKeys(["joki_build_config_v2"]);
      toast.success("Build Karakter ditambahkan ke Keranjang Layanan!");
    } else if (activeCategory === "Maintenance") {
      addItem({
        kind: "MAINTENANCE",
        label: selectedProduct.name,
        maintenanceConfig: selectedProduct.details ?? {},
        estimatedPrice: selectedProduct.price,
      });
      clearStickyKeys(["joki_maintenance_config_v1"]);
      toast.success("Paket Maintenance ditambahkan ke Keranjang Layanan!");
    } else {
      const selectedIdsRaw = Array.isArray(selectedProduct.details?.selectedIds)
        ? selectedProduct.details.selectedIds
        : [];
      const selectedAreasRaw = Array.isArray(selectedProduct.details?.selectedAreas)
        ? selectedProduct.details.selectedAreas
        : [];
      const allQuestIds = Array.from(new Set([...selectedIdsRaw, ...selectedAreasRaw])).filter(
        (id): id is string => typeof id === "string" && id.trim() !== "",
      );
      if (allQuestIds.length === 0) {
        toast.error("Tidak ada quest/area yang dipilih.");
        return;
      }
      addItem({
        kind: "QUEST_BUNDLE",
        label: selectedProduct.name,
        questIds: allQuestIds,
        estimatedPrice: selectedProduct.price,
      });
      if (activeCategory === "Eksplorasi Map") {
        clearStickyKeys(["joki_mapExploration_selection_v2"]);
      } else if (activeCategory === "Quest" && selectedQuestType) {
        const prefix = QUEST_STORAGE_PREFIX_BY_TYPE[selectedQuestType];
        if (prefix) clearStickyKeys([`joki_${prefix}_selection_v2`]);
      }
      toast.success(`${selectedProduct.name} ditambahkan ke Keranjang Layanan!`);
    }
  };

  const handleConfirmPurchase = useCallback(async () => {
    if (!selectedProduct || submitLockRef.current) return;

    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      const payload: CheckoutPayload = {
        paymentMethod,
        loginMethod,
        gameEmail: accountEmail,
        gameServer: server,
        contactWhatsapp,
        customerNote,
        ...(activePromoCode ? { promoCode: activePromoCode } : {}),
      };

      if (activeCategory === "Build Karakter") {
        payload.buildConfig = selectedProduct.details;
      } else if (activeCategory === "Maintenance") {
        payload.maintenanceConfig = selectedProduct.details;
      } else {
        const selectedIdsRaw = Array.isArray(selectedProduct.details?.selectedIds)
          ? selectedProduct.details.selectedIds
          : [];
        const selectedAreasRaw = Array.isArray(selectedProduct.details?.selectedAreas)
          ? selectedProduct.details.selectedAreas
          : [];
        const allQuestIds = Array.from(new Set([...selectedIdsRaw, ...selectedAreasRaw])).filter(
          (id): id is string => typeof id === "string" && id.trim() !== "",
        );

        if (allQuestIds.length === 0) {
          toast.error("Tidak ada item yang dapat dicheckout.");
          return;
        }
        payload.questIds = allQuestIds;
      }

      if (!loginMethod || !accountEmail || !server || !contactWhatsapp || !paymentMethod) {
        toast.error("Mohon lengkapi data akun, nomor WhatsApp, dan metode pembayaran.");
        return;
      }

      const res = await processCheckout(payload);

      if (res.success) {
        // Bersihkan pilihan layanan yang baru saja dipesan agar tidak terpesan ganda
        if (activeCategory === "Build Karakter") {
          clearStickyKeys(["joki_build_config_v2"]);
        } else if (activeCategory === "Maintenance") {
          clearStickyKeys(["joki_maintenance_config_v1"]);
        } else if (activeCategory === "Eksplorasi Map") {
          clearStickyKeys(["joki_mapExploration_selection_v2"]);
        } else if (activeCategory === "Quest" && selectedQuestType) {
          const prefix = QUEST_STORAGE_PREFIX_BY_TYPE[selectedQuestType];
          if (prefix) clearStickyKeys([`joki_${prefix}_selection_v2`]);
        }

        setAppliedPromo(null);
        setPromoInput("");
        toast.success(
          `Pesanan dibuat! Total Tagihan Sah: ${formatRupiah(res.calculatedTotal || 0)}`,
        );
        setIsConfirmOpen(false);
        router.push(`/invoice/${res.orderId}`);
      } else {
        if (res.requiresAuth) {
          setIsConfirmOpen(false);
          setIsAuthGateOpen(true);
        }
        toast.error(res.message || "Gagal melakukan checkout.");
      }
    } catch (err) {
      console.error("Failed to checkout:", err);
      toast.error("Terjadi kesalahan sistem saat checkout.");
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }, [
    selectedProduct,
    router,
    activeCategory,
    selectedQuestType,
    paymentMethod,
    loginMethod,
    accountEmail,
    server,
    contactWhatsapp,
    customerNote,
    activePromoCode,
  ]);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#090B10]">
      <AtmosphericBackdrop />

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-8 p-4 pt-24 pb-32 lg:grid-cols-12 lg:p-8 lg:pt-28 lg:pb-32">
        <SidebarProfile stats={stats} />

        <section className="lg:col-span-9 space-y-6">
          {/* ─── BAGIAN 1: PILIH PRODUK ─── */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#11151E]/95 text-[#F4F2EC] p-6">
            <h2 className="text-sm font-bold tracking-tight text-[#F4F2EC] flex items-center gap-2 mb-5">
              <ShoppingBag className="h-4 w-4 text-[#E5B95C]" />
              Pilih Layanan Joki
            </h2>
            <div className="mb-8">
              <CategoryTabs active={activeCategory} onChange={handleCategoryChange} />
            </div>
            {activeCategory === "Quest" ? (
              <div className="space-y-8">
                {/* Layer 1: Pilih Jenis Quest */}
                <div>
                  <h3 className="text-base font-semibold text-[#F4F2EC] mb-4">Pilih Jenis Quest</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {questTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedQuestType(type)}
                        className={`px-4 py-3 rounded-xl text-sm font-semibold transition-colors duration-200 border cursor-pointer ${
                          selectedQuestType === type
                            ? "bg-[#E5B95C] text-[#090B10] border-[#E5B95C]"
                            : "bg-[#090B10] text-[#9CA6BA] border-white/[0.08] hover:border-white/20 hover:text-[#F4F2EC]"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Layer 2: Katalog Berdasarkan Pilihan */}
                {selectedQuestType && (
                  <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                    <h3 className="text-lg font-bold text-white mb-4">Katalog {selectedQuestType}</h3>
                    {selectedQuestType === "Main Quest" ? (
                      <QuestCatalogUI
                        key="mainQuest"
                        dbCategories={dbCategories.filter((c) => c.type === "MAIN")}
                        storageKeyPrefix="mainQuest"
                        onTotalChange={setQuestTotal}
                        onSelectionChange={setQuestSelectedIds}
                      />
                    ) : selectedQuestType === "Exploration Quest" ? (
                      <QuestCatalogUI
                        key="explorationQuest"
                        dbCategories={dbCategories.filter((c) => c.type === "EXPLORATION")}
                        storageKeyPrefix="explorationQuest"
                        onTotalChange={setQuestTotal}
                        onSelectionChange={setQuestSelectedIds}
                      />
                    ) : selectedQuestType === "Companion Quest" ? (
                      <QuestCatalogUI
                        key="companionQuest"
                        dbCategories={dbCategories.filter((c) => c.type === "COMPANION")}
                        storageKeyPrefix="companionQuest"
                        onTotalChange={setQuestTotal}
                        onSelectionChange={setQuestSelectedIds}
                      />
                    ) : selectedQuestType === "Side Quest" ? (
                      <QuestCatalogUI
                        key="sideQuest"
                        dbCategories={dbCategories.filter((c) => c.type === "SIDE")}
                        storageKeyPrefix="sideQuest"
                        onTotalChange={setQuestTotal}
                        onSelectionChange={setQuestSelectedIds}
                      />
                    ) : (
                      <div className="p-8 border border-dashed border-slate-700 rounded-xl bg-slate-800/40 text-slate-400 text-center text-sm">
                        Pilih jenis quest di atas untuk melihat katalog.
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : activeCategory === "Build Karakter" ? (
              <BuildCatalog
                characters={dbCharacters}
                onProductChange={setBuildProduct}
                priceOverrides={priceOverrides}
              />
            ) : activeCategory === "Maintenance" ? (
              <MaintenanceCatalog
                onProductChange={setMaintenanceProduct}
                priceOverrides={priceOverrides}
              />
            ) : activeCategory === "Eksplorasi Map" ? (
              <QuestCatalogUI
                key="mapExploration"
                dbCategories={dbCategories.filter((c) => c.type === "MAP_EXPLORATION")}
                storageKeyPrefix="mapExploration"
                onTotalChange={setExplorationTotal}
                onSelectionChange={setExplorationSelectedAreas}
              />
            ) : null}
          </div>

          <CheckoutFormSection
            idPrefix="dash"
            loginMethod={loginMethod}
            onLoginMethodChange={setLoginMethod}
            accountEmail={accountEmail}
            onAccountEmailChange={setAccountEmail}
            server={server}
            onServerChange={setServer}
            contactWhatsapp={contactWhatsapp}
            onContactWhatsappChange={setContactWhatsapp}
            customerNote={customerNote}
            onCustomerNoteChange={setCustomerNote}
            promoInput={promoInput}
            onPromoInputChange={setPromoInput}
            promoLoading={promoLoading}
            promoDisabled={!selectedProduct}
            activePromoCode={activePromoCode}
            activePromoDiscount={activePromoDiscount}
            activePromoDescription={appliedPromo?.description}
            onApplyPromo={handleApplyPromo}
            onRemovePromo={() => {
              setAppliedPromo(null);
              setPromoInput("");
            }}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
          />
        </section>
      </div>

      {/* ─── STICKY FOOTER NAVIGASI PESANAN ─── */}
      <div className="fixed bottom-0 left-0 w-full z-50 border-t border-white/[0.1] bg-[#0D1119]/95 backdrop-blur-md py-2.5 sm:py-3.5">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6">
          <div className="flex flex-col min-w-0">
            <span className="text-[#9CA6BA] text-[11px] sm:text-xs font-medium truncate">
              {selectedProduct ? selectedProduct.name : "Belum ada layanan dipilih"}
            </span>
            <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5">
              <span className="hidden sm:inline text-[#9CA6BA] text-xs">Total:</span>
              <span className="text-[#E5B95C] text-base sm:text-xl font-bold font-mono tracking-tight tabular-nums whitespace-nowrap">
                {selectedProduct ? formatRupiah(finalPayablePrice) : "Rp 0"}
              </span>
              {activePromoDiscount > 0 && selectedProduct && (
                <span className="text-xs text-[#667085] line-through tabular-nums hidden sm:inline">
                  {formatRupiah(selectedProduct.price)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative rounded-xl border border-white/[0.12] bg-[#181E2B] hover:border-[#E5B95C]/40 text-[#F4F2EC] font-semibold px-2.5 sm:px-3 py-2.5 text-xs sm:text-sm transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Buka Keranjang Layanan"
            >
              <ShoppingCart className="h-4 w-4 text-[#E5B95C]" />
              <span className="hidden md:inline">Keranjang</span>
              {itemCount > 0 && (
                <span className="rounded-full bg-[#E5B95C] text-[#090B10] text-[10px] font-extrabold px-1.5 py-0.5 leading-none tabular-nums">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!selectedProduct}
              aria-label="Tambah ke Keranjang"
              className="rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-40 text-[#F4F2EC] font-semibold px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Keranjang</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!selectedProduct) {
                  toast.error("Pilih produk joki terlebih dahulu");
                  return;
                }
                if (authStatus !== "authenticated") {
                  setIsAuthGateOpen(true);
                  return;
                }
                if (!isFormComplete) {
                  toast.error("Lengkapi informasi akun, nomor WhatsApp, dan pilih metode pembayaran");
                  return;
                }
                setIsConfirmOpen(true);
              }}
              className="bg-[#E5B95C] hover:bg-[#EFC974] active:scale-[0.98] text-[#090B10] font-bold px-3 sm:px-6 py-2.5 rounded-xl transition-all flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer"
            >
              {authStatus !== "authenticated" && <LogIn className="h-4 w-4 shrink-0" />}
              <span className="hidden sm:inline">{authStatus !== "authenticated" ? "Masuk & Order!" : "Order Sekarang!"}</span>
              <span className="sm:hidden">{authStatus !== "authenticated" ? "Masuk" : "Order"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── MODAL KONFIRMASI ORDER ─── */}
      {isConfirmOpen && selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dash-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-800 px-6 py-4 flex items-center justify-between">
              <h3 id="dash-confirm-title" className="text-lg font-bold text-white flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                KONFIRMASI ORDER
              </h3>
              <button
                type="button"
                aria-label="Tutup konfirmasi order"
                onClick={() => setIsConfirmOpen(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Order Summary */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Ringkasan Pesanan</h4>
                <div className="rounded-lg border border-slate-200 bg-slate-50 divide-y divide-slate-200">
                  <div className="flex items-center justify-between px-4 py-2.5 gap-3">
                    <span className="text-sm text-slate-600">Item Pembelian</span>
                    <span className="text-sm font-semibold text-slate-900 text-right">{selectedProduct.name}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-sm text-slate-600">Kategori</span>
                    <span className="text-sm font-semibold text-slate-900">{selectedProduct.category}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-sm text-slate-600">Server</span>
                    <span className="text-sm font-semibold text-slate-900">{server}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-sm text-slate-600">WhatsApp</span>
                    <span className="text-sm font-semibold text-slate-900">{contactWhatsapp}</span>
                  </div>
                  {activePromoCode && activePromoDiscount > 0 && (
                    <div className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-sm text-emerald-700 font-medium">Promo ({activePromoCode})</span>
                      <span className="text-sm font-bold text-emerald-600 tabular-nums">
                        -{formatRupiah(activePromoDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-sm text-slate-600">Metode Pembayaran</span>
                    <span className="text-sm font-semibold text-blue-600">{paymentMethod}</span>
                  </div>
                </div>
              </div>

              {/* Total */}
              <div className="flex items-center justify-between rounded-lg bg-blue-50 border border-blue-200 px-4 py-3">
                <span className="text-sm font-semibold text-slate-700">Total Pembayaran</span>
                <span className="text-xl font-bold text-blue-700 tabular-nums">{formatRupiah(finalPayablePrice)}</span>
              </div>

              {/* T&C Warning */}
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3">
                <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-700 leading-relaxed">
                  Dengan menekan &quot;BELI SEKARANG&quot;, Anda menyetujui{" "}
                  <Link href="/syarat-ketentuan" target="_blank" className="font-semibold underline hover:text-amber-900">
                    Syarat &amp; Ketentuan
                  </Link>{" "}
                  Apiao Boost. Proses joki dimulai setelah pembayaran berhasil dikonfirmasi.
                </p>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConfirmOpen(false)}
                  className="flex-1 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  BATAL
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="inline-block h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4" />
                      BELI SEKARANG
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CheckoutAuthGateModal open={isAuthGateOpen} onClose={() => setIsAuthGateOpen(false)} />

      <CartDrawer
        loginMethod={loginMethod}
        accountEmail={accountEmail}
        server={server}
        contactWhatsapp={contactWhatsapp}
        customerNote={customerNote}
        paymentMethod={paymentMethod}
      />
    </div>
  );
}

export default function DashboardClient({
  dbCategories,
  dbCharacters,
  priceOverrides,
  stats,
}: {
  dbCategories: DbQuestCategoryRecord[];
  dbCharacters: ResonatorOption[];
  priceOverrides: PriceOverrideMap;
  stats: DashboardStatsDTO;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
          Memuat katalog...
        </div>
      }
    >
      <DashboardContent
        dbCategories={dbCategories}
        dbCharacters={dbCharacters}
        priceOverrides={priceOverrides}
        stats={stats}
      />
    </Suspense>
  );
}
