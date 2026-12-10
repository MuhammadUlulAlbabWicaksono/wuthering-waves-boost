"use client";

import { useState, useCallback, useMemo, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Star, ShoppingBag, User, CreditCard, ShoppingCart, AlertTriangle, ChevronDown, X, Tag, CheckCircle2, Plus, LogIn } from "lucide-react";
import toast from "react-hot-toast";
import QuestCatalogUI, { type DbQuestCategoryRecord } from "@/components/QuestCatalogUI";
import BuildCatalog, { type BuildProduct, type ResonatorOption } from "@/components/BuildCatalog";
import MaintenanceCatalog, { type MaintenanceProduct } from "@/components/MaintenanceCatalog";
import CartDrawer from "@/components/CartDrawer";
import CheckoutAuthGateModal from "@/components/CheckoutAuthGateModal";
import { useCart } from "@/context/CartContext";
import { useStickyState, clearStickyKeys } from "@/hooks/useStickyState";
import { processCheckout, type CheckoutPayload } from "@/app/actions/checkout";
import { validatePromoCodePreview } from "@/app/actions/promo";
import { PAYMENT_METHODS, SERVERS, type PaymentMethod, type PriceOverrideMap } from "@/lib/pricing";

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

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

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
      <div className="rounded-xl border border-slate-700/60 bg-slate-900/85 shadow-2xl shadow-black/50 text-white backdrop-blur-md p-6 sticky top-28">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-800 text-slate-300">
            <User className="h-10 w-10" />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold text-slate-100">Apiao Booster Team</h2>
            <p className="mt-0.5 text-sm text-slate-300">Booster Profesional</p>
          </div>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
            ))}
            <span className="ml-1 text-sm font-medium text-slate-300">{ratingText}</span>
          </div>
        </div>
        <div className="my-6 h-px bg-slate-700/60" />
        <div className="space-y-4">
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
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-300">{label}</span>
      <span className="text-sm font-medium text-slate-100">{value}</span>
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
          className={`rounded-lg px-4 py-2 text-sm font-medium border transition-colors flex items-center gap-2 ${
            active === cat
              ? "bg-slate-800 text-white border-slate-800 shadow-md"
              : "border-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white"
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
    <div
      className="relative min-h-screen w-full bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: "url('/image/background/background.webp')" }}
    >
      {/* Overlay Background */}
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm pointer-events-none" />

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-8 p-4 pt-24 lg:grid-cols-12 lg:p-8 lg:pt-28">
        <SidebarProfile stats={stats} />

        <section className="lg:col-span-9 space-y-6">
          {/* ─── BAGIAN 1: PILIH PRODUK ─── */}
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/85 shadow-2xl shadow-black/50 text-white backdrop-blur-md p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-100 flex items-center gap-2 mb-6">
              <ShoppingBag className="h-4 w-4" />
              Pilih Produk
            </h2>
            <div className="mb-8">
              <CategoryTabs active={activeCategory} onChange={handleCategoryChange} />
            </div>
            {activeCategory === "Quest" ? (
              <div className="space-y-8">
                {/* Layer 1: Pilih Jenis Quest */}
                <div>
                  <h3 className="text-lg font-bold text-white mb-4">Pilih Jenis Quest</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {questTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedQuestType(type)}
                        className={`px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${
                          selectedQuestType === type
                            ? "bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)] border border-blue-400"
                            : "bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700"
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

          {/* ─── BAGIAN 2: INFORMASI AKUN & KONTAK ─── */}
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/85 shadow-2xl shadow-black/50 text-white backdrop-blur-md p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-100 flex items-center gap-2 mb-2">
              <User className="h-4 w-4" />
              Informasi Akun &amp; Kontak
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Kami tidak menyimpan password di website. Tim booster Apiao Boost akan menghubungi Nomor WhatsApp Anda setelah pembayaran lunas untuk koordinasi login / OTP.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="dash-login-method" className="block text-xs font-semibold text-slate-100 mb-1.5">
                  Metode Login
                </label>
                <div className="relative">
                  <select
                    id="dash-login-method"
                    value={loginMethod}
                    onChange={(e) => setLoginMethod(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 pr-8 text-sm text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  >
                    <option value="Kuro Games">Kuro Games</option>
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label htmlFor="dash-game-email" className="block text-xs font-semibold text-slate-100 mb-1.5">
                  Email Akun Game <span className="text-red-400">*</span>
                </label>
                <input
                  id="dash-game-email"
                  type="email"
                  placeholder="email@example.com"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                />
              </div>
              <div>
                <label htmlFor="dash-server" className="block text-xs font-semibold text-slate-100 mb-1.5">
                  Server <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    id="dash-server"
                    value={server}
                    onChange={(e) => setServer(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 pr-8 text-sm text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  >
                    <option value="">Pilih Server...</option>
                    {SERVERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="dash-whatsapp" className="block text-xs font-semibold text-slate-100 mb-1.5">
                  Nomor WhatsApp Aktif <span className="text-red-400">*</span>
                </label>
                <input
                  id="dash-whatsapp"
                  type="tel"
                  placeholder="081234567890"
                  value={contactWhatsapp}
                  onChange={(e) => setContactWhatsapp(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                />
              </div>
              <div>
                <label htmlFor="dash-note" className="block text-xs font-semibold text-slate-100 mb-1.5">
                  ID Discord / Catatan Tambahan <span className="text-slate-400 font-normal">(Opsional)</span>
                </label>
                <input
                  id="dash-note"
                  type="text"
                  maxLength={300}
                  placeholder="Contoh: Discord username / jam online"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* ─── BAGIAN 3: KODE PROMO ─── */}
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/85 shadow-2xl shadow-black/50 text-white backdrop-blur-md p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-100 flex items-center gap-2 mb-3">
              <Tag className="h-4 w-4 text-cyan-400" />
              Kode Promo <span className="text-slate-400 font-normal normal-case tracking-normal">(Opsional)</span>
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="dash-promo-code" className="sr-only">
                Kode Promo
              </label>
              <input
                id="dash-promo-code"
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="Masukkan kode promo (contoh: WUWA10)"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
              {activePromoCode ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo(null);
                    setPromoInput("");
                  }}
                  className="rounded-lg border border-red-500/40 bg-red-950/40 px-5 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-950/70 transition-colors"
                >
                  Hapus Promo
                </button>
              ) : (
                <button
                  type="button"
                  disabled={promoLoading || !selectedProduct}
                  onClick={handleApplyPromo}
                  className="rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold px-6 py-2.5 text-sm transition-colors shrink-0"
                >
                  {promoLoading ? "Memeriksa..." : "Terapkan"}
                </button>
              )}
            </div>
            {activePromoCode && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-3.5 py-2 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Promo <strong className="font-mono">{activePromoCode}</strong> aktif — potongan{" "}
                  <strong>{formatRupiah(activePromoDiscount)}</strong>
                  {appliedPromo?.description ? ` (${appliedPromo.description})` : ""}
                </span>
              </div>
            )}
          </div>

          {/* ─── BAGIAN 4: METODE PEMBAYARAN ─── */}
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/85 shadow-2xl shadow-black/50 text-white backdrop-blur-md p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-100 flex items-center gap-2 mb-4">
              <CreditCard className="h-4 w-4" />
              Metode Pembayaran
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm font-semibold transition-all duration-200 ${
                    paymentMethod === method
                      ? "border-blue-500 bg-blue-600/20 text-blue-400 shadow-sm"
                      : "border-slate-700/50 bg-slate-800/80 text-slate-300 hover:border-slate-600 hover:bg-slate-700"
                  }`}
                >
                  <CreditCard className={`h-6 w-6 ${paymentMethod === method ? "text-blue-500" : "text-slate-400"}`} />
                  {method}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ─── STICKY FOOTER NAVIGASI PESANAN ─── */}
      <div className="fixed bottom-0 left-0 w-full z-50 bg-blue-700 py-3 shadow-[0_-4px_10px_rgba(0,0,0,0.4)]">
        <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex flex-col min-w-0">
            <span className="text-slate-200 text-xs sm:text-sm font-medium truncate">
              {selectedProduct ? selectedProduct.name : "Belum ada layanan yang dipilih"}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-slate-200 text-xs sm:text-sm">Total:</span>
              <span className="text-white text-lg sm:text-xl font-extrabold tracking-wide tabular-nums">
                {selectedProduct ? formatRupiah(finalPayablePrice) : "Rp 0"}
              </span>
              {activePromoDiscount > 0 && selectedProduct && (
                <span className="text-xs text-blue-200 line-through tabular-nums hidden sm:inline">
                  {formatRupiah(selectedProduct.price)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative rounded-md border border-blue-400/50 bg-blue-900/70 hover:bg-blue-800 text-white font-semibold px-3 py-2.5 text-xs sm:text-sm transition-colors flex items-center gap-1.5"
              title="Buka Keranjang Layanan"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden md:inline">Keranjang</span>
              {itemCount > 0 && (
                <span className="rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.5 leading-none">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!selectedProduct}
              className="rounded-md border border-white/25 bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white font-semibold px-3 sm:px-4 py-2.5 text-xs sm:text-sm transition-colors flex items-center gap-1"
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
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 sm:px-7 py-2.5 rounded-md transition-colors flex items-center gap-2 text-xs sm:text-base"
            >
              {authStatus !== "authenticated" && <LogIn className="h-4 w-4 shrink-0" />}
              <span>{authStatus !== "authenticated" ? "Masuk & Order!" : "Order Sekarang!"}</span>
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
