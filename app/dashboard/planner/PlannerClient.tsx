"use client";

import { useState, useCallback, useMemo, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Plus, X, Check, MousePointerClick, ShoppingCart, AlertTriangle, LogIn } from "lucide-react";
import toast from "react-hot-toast";
import { CHARACTERS_BY_ELEMENT, type Sonata } from "@/lib/data/characters";
import { HOLOGRAM_BOSSES } from "@/lib/data/bosses";
import { ENDGAME_MODES, calculateEndgamePrice, type EndgameConfig, type EndgameMode, type PaymentMethod, type PriceOverrideMap } from "@/lib/pricing";
import { formatRupiah } from "@/lib/format";
import { useStickyState } from "@/hooks/useStickyState";
import { useCart } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";
import CheckoutAuthGateModal from "@/components/CheckoutAuthGateModal";
import CheckoutFormSection from "@/components/CheckoutFormSection";
import {
  AtmosphericBackdrop,
  BossEmblem,
  ElementEmblem,
  GameModeIcon,
  ResonatorMonogram,
} from "@/components/brand/OriginalVisuals";
import { processCheckout } from "@/app/actions/checkout";
import { validatePromoCodePreview } from "@/app/actions/promo";

/* ─────────────────────────────────────
   TYPES & DATA
   ───────────────────────────────────── */

interface Character {
  id: string;
  name: string;
  tier: string;
  sonata: string;
  rarity: number;
}

type SlotValue = Character | null;

interface TeamRow {
  id: string;
  slots: [SlotValue, SlotValue, SlotValue];
}

const modes = ENDGAME_MODES;
type Mode = EndgameMode;

const MODE_ICONS: Record<Mode, React.ReactNode> = {
  ToA: <GameModeIcon mode="ToA" className="h-4 w-4" />,
  Whiwa: <GameModeIcon mode="Whiwa" className="h-4 w-4" />,
  Matrix: <GameModeIcon mode="Matrix" className="h-4 w-4" />,
  Hologram: <GameModeIcon mode="Hologram" className="h-4 w-4" />,
};

const DEFAULT_ROWS: Record<Mode, number> = {
  ToA: 4,
  Whiwa: 2,
  Matrix: 3,
  Hologram: 1,
};

const VIGOR_CONFIG: Record<Mode, { max: number; cost: number }> = {
  ToA: { max: 10, cost: 5 },
  Whiwa: { max: 10, cost: 5 },
  Matrix: { max: 2, cost: 1 },
  Hologram: { max: 10, cost: 5 },
};

// Sumber data: lib/data/characters.ts (sama dengan seed tabel Character).
// Urutan tampilan roster Planner dipertahankan seperti sebelumnya.
const PLANNER_ELEMENT_ORDER: Sonata[] = ["Electro", "Havoc", "Spectro", "Fusion", "Aero", "Glacio"];

const characters: Character[] = PLANNER_ELEMENT_ORDER.flatMap((element) =>
  CHARACTERS_BY_ELEMENT[element].map((char) => ({
    id: char.id,
    name: char.name,
    sonata: element,
    rarity: char.rarity,
    tier: char.rarity === 5 ? "S" : "A",
  })),
);

/* ─────────────────────────────────────
   BOSS DATA (Hologram Mode)
   ───────────────────────────────────── */

interface Boss {
  id: string;
  name: string;
  category: string;
}

// Sumber data: lib/data/bosses.ts (juga dipakai server untuk validasi checkout).
const mockBosses: Boss[] = HOLOGRAM_BOSSES.map((boss) => ({
  ...boss,
}));

const bossCategories = [...new Set(mockBosses.map((b) => b.category))];

/* ─────────────────────────────────────
   HELPERS
   ───────────────────────────────────── */

let rowCounter = 0;
function makeEmptyRow(): TeamRow {
  rowCounter += 1;
  return {
    id: `row-${rowCounter}-${Date.now()}`,
    slots: [null, null, null],
  };
}

function makeRows(count: number): TeamRow[] {
  return Array.from({ length: count }, () => makeEmptyRow());
}

function countUsage(charId: string, teams: TeamRow[]): number {
  let count = 0;
  for (const row of teams) {
    for (const slot of row.slots) {
      if (slot?.id === charId) count++;
    }
  }
  return count;
}

/* ─────────────────────────────────────
   CHARACTER ROSTER ICON
   ───────────────────────────────────── */

function CharacterIcon({
  char,
  vigor,
  maxVigor,
  disabled,
  alreadyInTeam,
  showVigor,
  onClick,
}: {
  char: Character;
  vigor: number;
  maxVigor: number;
  disabled: boolean;
  alreadyInTeam: boolean;
  showVigor: boolean;
  onClick: () => void;
}) {
  const isBlocked = disabled || alreadyInTeam;

  return (
    <button
      type="button"
      onClick={isBlocked ? undefined : onClick}
      disabled={isBlocked}
      className={`group relative flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition-all duration-150 ${isBlocked
        ? "cursor-not-allowed opacity-45 grayscale"
        : "cursor-pointer hover:-translate-y-0.5 hover:bg-white/[0.05]"
        }`}
    >
      {/* Original Monogram Box */}
      <div className="relative">
        <ResonatorMonogram
          name={char.name}
          element={char.sonata}
          rarity={char.rarity}
          size="md"
        />

        {/* Element vector mark — top-left */}
        <div className="absolute -top-1 -left-1 z-10 flex h-5 w-5 items-center justify-center rounded-md border border-white/10 bg-[#090B10]">
          <ElementEmblem element={char.sonata} className="h-3 w-3" />
        </div>

        {/* Already-in-team check */}
        {alreadyInTeam && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-[#090B10]/75 z-20">
            <Check className="h-5 w-5 text-[#2DD4BF]" />
          </div>
        )}
      </div>

      {/* Name */}
      <span
        className={`max-w-[68px] truncate text-center text-[10px] leading-tight ${alreadyInTeam
          ? "text-emerald-400/70"
          : disabled
            ? "text-slate-500"
            : "text-slate-300 group-hover:text-white"
          }`}
      >
        {char.name}
      </span>

      {/* Vigor pill */}
      {showVigor && !alreadyInTeam && (
        <span
          className={`rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide border ${vigor === 0
            ? "bg-red-950/40 text-red-400 border-red-900/50"
            : vigor < maxVigor
              ? "bg-amber-950/40 text-amber-400 border-amber-900/50"
              : "bg-emerald-950/40 text-emerald-400 border-emerald-900/50"
            }`}
        >
          {vigor}/{maxVigor}
        </span>
      )}
    </button>
  );
}

/* ─────────────────────────────────────
   TEAM SLOT
   ───────────────────────────────────── */

function TeamSlot({
  character,
  onRemove,
}: {
  character: SlotValue;
  onRemove: () => void;
}) {
  if (character) {
    return (
      <button
        type="button"
        onClick={onRemove}
        className="group relative flex h-[56px] w-[56px] sm:h-[72px] sm:w-[72px] shrink-0 cursor-pointer items-center justify-center rounded-xl transition-all duration-150"
      >
        <ResonatorMonogram
          name={character.name}
          element={character.sonata}
          rarity={character.rarity}
          size="md"
        />

        {/* Name label */}
        <span className="absolute -bottom-5 max-w-[60px] sm:max-w-[72px] truncate text-center text-[10px] font-medium text-[#9CA6BA]">
          {character.name}
        </span>

        {/* Hover remove indicator */}
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-red-950/75 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          <X className="h-5 w-5 text-red-300" />
        </div>
      </button>
    );
  }

  return (
    <div className="flex h-[56px] w-[56px] sm:h-[72px] sm:w-[72px] shrink-0 items-center justify-center rounded-xl border border-dashed border-white/[0.16] bg-[#090B10]/60 transition-colors">
      <Plus className="h-5 w-5 text-[#667085]" />
    </div>
  );
}

/* ─────────────────────────────────────
   TEAM ROW
   ───────────────────────────────────── */

function TeamRowComponent({
  row,
  index,
  isActive,
  onSelect,
  onRemoveChar,
  onDeleteRow,
}: {
  row: TeamRow;
  index: number;
  isActive: boolean;
  onSelect: () => void;
  onRemoveChar: (slotIndex: number) => void;
  onDeleteRow: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`group/row flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-3.5 transition-all duration-200 sm:gap-5 sm:px-4 sm:py-4 ${isActive
        ? "border-[#2DD4BF]/50 bg-[#2DD4BF]/[0.07] ring-1 ring-[#2DD4BF]/20"
        : "border-white/[0.08] bg-[#090B10]/70 hover:border-white/20 hover:bg-[#181E2B]/70"
        }`}
    >
      {/* Row number */}
      <div
        className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg text-xs sm:text-sm font-bold transition-colors ${isActive
          ? "bg-[#2DD4BF] text-[#090B10]"
          : "bg-[#181E2B] text-[#9CA6BA]"
          }`}
      >
        {index + 1}
      </div>

      {/* 3 Slots */}
      <div className="flex items-start gap-2 sm:gap-3">
        {row.slots.map((slot, si) => (
          <TeamSlot
            key={`${row.id}-slot-${si}`}
            character={slot}
            onRemove={() => onRemoveChar(si)}
          />
        ))}
      </div>

      {/* Spacer */}
      <div className="flex-1 min-w-0" />

      {/* Delete row button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDeleteRow();
        }}
        className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg text-[#9CA6BA] transition-all duration-200 hover:bg-red-950/50 hover:text-red-400"
        title="Hapus baris tim"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ─────────────────────────────────────
   BOSS ROSTER ICON
   ───────────────────────────────────── */

function BossIcon({
  boss,
  isSelected,
  onClick,
}: {
  boss: Boss;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={isSelected ? undefined : onClick}
      disabled={isSelected}
      className={`group relative flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition-all duration-150 ${isSelected
        ? "cursor-not-allowed opacity-45 grayscale"
        : "cursor-pointer hover:-translate-y-0.5 hover:bg-white/[0.05]"
        }`}
    >
      <div className="relative">
        <BossEmblem name={boss.name} category={boss.category} size="md" />
        {isSelected && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-[#090B10]/75">
            <Check className="h-5 w-5 text-[#2DD4BF]" />
          </div>
        )}
      </div>
      <span className={`max-w-[68px] truncate text-center text-[10px] leading-tight ${isSelected ? "text-[#2DD4BF]" : "text-[#9CA6BA] group-hover:text-[#F4F2EC]"
        }`}>
        {boss.name}
      </span>
    </button>
  );
}

/* ─────────────────────────────────────
   SELECTED BOSS ITEM
   ───────────────────────────────────── */

function SelectedBossItem({
  boss,
  onRemove,
}: {
  boss: Boss;
  onRemove: () => void;
}) {
  return (
    <div className="group relative flex items-center gap-3 rounded-xl border border-white/[0.1] bg-[#181E2B] p-2 pr-8 transition-colors hover:border-[#E5B95C]/40">
      <BossEmblem name={boss.name} category={boss.category} size="sm" />
      <span className="text-xs font-medium text-[#F4F2EC]">{boss.name}</span>
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[#9CA6BA] transition-colors hover:bg-red-950/60 hover:text-red-300 cursor-pointer"
        title="Hapus boss"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

/* ─────────────────────────────────────
   MAIN PAGE
   ───────────────────────────────────── */

function PlannerContent({ priceOverrides }: { priceOverrides?: PriceOverrideMap }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { status: authStatus } = useSession();
  const { addItem, itemCount, setIsOpen: setCartOpen } = useCart();

  const tabParam = searchParams.get("tab");
  const initialMode = modes.find((m) => m.toLowerCase() === tabParam?.toLowerCase()) || "ToA";

  const [activeMode, setActiveMode] = useState<Mode>(initialMode as Mode);
  const [teams, setTeams] = useState<TeamRow[]>(() =>
    makeRows(DEFAULT_ROWS[initialMode as Mode]),
  );
  const [activeTeamIndex, setActiveTeamIndex] = useState<number | null>(null);
  const [selectedBosses, setSelectedBosses] = useState<Boss[]>([]);
  const [activeFilter, setActiveFilter] = useState("All");

  /* ── Account Info & Payment Form State (shared sticky keys with Dashboard) ── */
  const [loginMethod, setLoginMethod] = useStickyState("Kuro Games", "joki_loginMethod");
  const [accountEmail, setAccountEmail] = useStickyState("", "joki_accountEmail");
  const [server, setServer] = useStickyState("", "joki_server");
  const [contactWhatsapp, setContactWhatsapp] = useStickyState("", "joki_contactWhatsapp");
  const [customerNote, setCustomerNote] = useStickyState("", "joki_customerNote");
  const [paymentMethod, setPaymentMethod] = useStickyState<PaymentMethod | "">("", "joki_paymentMethod");

  /* ── Confirmation Modal State ── */
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isAuthGateOpen, setIsAuthGateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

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
    if (!isConfirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitLockRef.current) {
        setIsConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isConfirmOpen]);

  /* ── Price Calculation (rumus identik dengan server: lib/pricing.ts) ── */
  const filledTeamCount = useMemo(() => {
    return teams.filter((row) => row.slots.some((s) => s !== null)).length;
  }, [teams]);

  const endgameConfig = useMemo<EndgameConfig>(() => ({
    mode: activeMode,
    teams: teams.map((row) => row.slots.filter((s): s is Character => s !== null).map((c) => c.id)),
    bosses: activeMode === "Hologram" ? selectedBosses.map((b) => b.id) : [],
  }), [activeMode, teams, selectedBosses]);

  const estimatedPrice = useMemo(() => calculateEndgamePrice(endgameConfig, priceOverrides), [endgameConfig, priceOverrides]);
  const activePromoDiscount =
    appliedPromo && appliedPromo.subtotalAtCheck === estimatedPrice ? appliedPromo.discountAmount : 0;
  const activePromoCode = activePromoDiscount > 0 && appliedPromo ? appliedPromo.code : undefined;
  const finalPayablePrice = Math.max(0, estimatedPrice - activePromoDiscount);

  const handleApplyPromo = async () => {
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed) {
      toast.error("Masukkan kode promo terlebih dahulu.");
      return;
    }
    setPromoLoading(true);
    try {
      const res = await validatePromoCodePreview(trimmed, estimatedPrice);
      if (res.success) {
        setAppliedPromo({
          code: res.code,
          discountAmount: res.discountAmount,
          subtotalAtCheck: estimatedPrice,
          description: res.description,
        });
        toast.success(`Kode ${res.code} diterapkan!`);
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

  /* ── Order Summary Items ── */
  const orderSummaryItems = useMemo(() => {
    const items: { label: string; detail: string }[] = [];
    const productName = `Joki End-Game: ${activeMode}${activeMode === "Hologram" && selectedBosses.length > 0 ? ` (${selectedBosses.length} Boss)` : ""} — ${filledTeamCount} Tim`;
    items.push({ label: "Item Pembelian", detail: productName });
    items.push({ label: "Kategori", detail: "End-Game" });
    items.push({ label: "Jumlah", detail: "1" });
    if (server) items.push({ label: "Server", detail: server });
    if (contactWhatsapp) items.push({ label: "WhatsApp", detail: contactWhatsapp });
    return items;
  }, [activeMode, filledTeamCount, selectedBosses, server, contactWhatsapp]);

  const handleAddEndgameToCart = () => {
    if (filledTeamCount === 0) {
      toast.error("Atur minimal 1 komposisi tim terlebih dahulu.");
      return;
    }
    const label = `Joki End-Game: ${activeMode}${activeMode === "Hologram" && selectedBosses.length > 0 ? ` (${selectedBosses.length} Boss)` : ""} — ${filledTeamCount} Tim`;
    addItem({
      kind: "ENDGAME_PLANNER",
      label,
      mode: activeMode,
      endgameConfig: { ...endgameConfig },
      estimatedPrice,
    });
    toast.success(`${label} ditambahkan ke Keranjang Layanan!`);
  };

  /* ── Handle Checkout Validation ── */
  const handleCheckout = () => {
    if (!activeMode) {
      toast.error("Pilih jasa joki terlebih dahulu");
      return;
    }
    if (filledTeamCount === 0) {
      toast.error("Atur komposisi tim di Team Planner terlebih dahulu");
      return;
    }
    if (authStatus !== "authenticated") {
      setIsAuthGateOpen(true);
      return;
    }
    if (!accountEmail.trim() || !loginMethod || !server || !contactWhatsapp.trim()) {
      toast.error("Lengkapi informasi akun dan Nomor WhatsApp terlebih dahulu");
      return;
    }
    if (!paymentMethod) {
      toast.error("Pilih metode pembayaran terlebih dahulu");
      return;
    }

    handleOpenConfirm();
  };

  /* ── Handle Open Confirm Modal ── */
  const handleOpenConfirm = () => {
    setIsConfirmOpen(true);
  };

  /* ── Handle Confirm Purchase ── */
  const handleConfirmPurchase = async () => {
    if (!paymentMethod || submitLockRef.current) return;
    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await processCheckout({
        paymentMethod,
        loginMethod,
        gameEmail: accountEmail,
        gameServer: server,
        contactWhatsapp,
        customerNote,
        endgameConfig,
        ...(activePromoCode ? { promoCode: activePromoCode } : {}),
      });

      if (res.success) {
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
      console.error("Failed to checkout end-game order:", err);
      toast.error("Terjadi kesalahan sistem saat checkout.");
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  /* ── Switch mode → reset teams ── */
  const switchMode = useCallback((mode: Mode) => {
    setActiveMode(mode);
    setTeams(makeRows(DEFAULT_ROWS[mode]));
    setActiveTeamIndex(null);
    setSelectedBosses([]);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `${pathname}?tab=${mode.toLowerCase()}`);
    }
  }, [pathname]);

  /* ── Vigor calculator ── */
  const vigorConfig = VIGOR_CONFIG[activeMode];

  const getRemainingVigor = useCallback(
    (charId: string) => {
      const used = countUsage(charId, teams);
      return Math.max(0, vigorConfig.max - used * vigorConfig.cost);
    },
    [teams, vigorConfig],
  );

  /* ── Disabled characters set ── */
  const disabledSet = useMemo(() => {
    const set = new Set<string>();
    for (const char of characters) {
      if (getRemainingVigor(char.id) <= 0) set.add(char.id);
    }
    return set;
  }, [getRemainingVigor]);

  /* ── Characters already in the active team ── */
  const charsInActiveTeam = useMemo(() => {
    const set = new Set<string>();
    if (activeTeamIndex !== null && teams[activeTeamIndex]) {
      for (const slot of teams[activeTeamIndex].slots) {
        if (slot) set.add(slot.id);
      }
    }
    return set;
  }, [activeTeamIndex, teams]);

  /* ── Is a team selected and does it have room? ── */
  const activeTeamHasRoom = useMemo(() => {
    if (activeTeamIndex === null) return false;
    const row = teams[activeTeamIndex];
    if (!row) return false;
    return row.slots.some((s) => s === null);
  }, [activeTeamIndex, teams]);

  /* ── Click handler: add character to selected team ── */
  const handleAddCharacter = useCallback(
    (character: Character) => {
      if (activeTeamIndex === null) return;
      const remaining = getRemainingVigor(character.id);
      if (remaining < vigorConfig.cost) return;

      setTeams((prev) => {
        const targetRow = prev[activeTeamIndex];
        if (!targetRow) return prev;

        // Prevent duplicate in same team
        if (targetRow.slots.some((slot) => slot?.id === character.id)) return prev;

        const newSlots = [...targetRow.slots] as TeamRow["slots"];
        const emptyIdx = newSlots.findIndex((s) => s === null);
        if (emptyIdx === -1) return prev;

        newSlots[emptyIdx] = character;
        return prev.map((row, i) =>
          i === activeTeamIndex ? { ...row, slots: newSlots } : row,
        );
      });
    },
    [activeTeamIndex, getRemainingVigor, vigorConfig.cost],
  );

  /* ── Click handler: remove character from slot ── */
  const handleRemoveCharacter = useCallback(
    (rowIndex: number, slotIndex: number) => {
      setTeams((prev) =>
        prev.map((row, ri) => {
          if (ri !== rowIndex) return row;
          const newSlots = [...row.slots] as TeamRow["slots"];
          newSlots[slotIndex] = null;
          return { ...row, slots: newSlots };
        }),
      );
    },
    [],
  );

  /* ── Delete entire row ── */
  const deleteRow = useCallback(
    (rowIndex: number) => {
      setTeams((prev) => prev.filter((_, i) => i !== rowIndex));
      setActiveTeamIndex((prev) => {
        if (prev === null) return null;
        if (prev === rowIndex) return null;
        if (prev > rowIndex) return prev - 1;
        return prev;
      });
    },
    [],
  );

  /* ── Add row (Matrix only) ── */
  const addRow = useCallback(() => {
    setTeams((prev) => [...prev, makeEmptyRow()]);
  }, []);

  /* ── Boss handlers (Hologram only) ── */
  const selectedBossIds = useMemo(
    () => new Set(selectedBosses.map((b) => b.id)),
    [selectedBosses],
  );

  const handleAddBoss = useCallback((boss: Boss) => {
    setSelectedBosses((prev) => {
      if (prev.some((b) => b.id === boss.id)) return prev;
      return [...prev, boss];
    });
  }, []);

  const handleRemoveBoss = useCallback((index: number) => {
    setSelectedBosses((prev) => prev.filter((_, i) => i !== index));
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#090B10]">
      <AtmosphericBackdrop />

      <div className="relative z-10 mx-auto max-w-5xl space-y-6 px-4 pt-24 pb-32 lg:px-8 lg:pt-28 lg:pb-36">
        {/* ─── Page Header ─── */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#F4F2EC] lg:text-3xl">
            Team Planner
          </h1>
          <p className="text-sm text-[#9CA6BA]">
            Atur komposisi tim untuk setiap mode End-Game. Vigor berkurang setiap penempatan.
          </p>
        </div>

        {/* ─── Mode Tabs ─── */}
        <div className="flex flex-wrap gap-2">
          {modes.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => switchMode(mode)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 border cursor-pointer ${activeMode === mode
                ? "bg-[#E5B95C] text-[#090B10] border-[#E5B95C] font-bold"
                : "bg-[#11151E] hover:bg-[#181E2B] text-[#9CA6BA] hover:text-[#F4F2EC] border-white/[0.08]"
                }`}
            >
              {MODE_ICONS[mode]}
              {mode}
            </button>
          ))}
        </div>

        {/* ─── TACTICAL HOLOGRAM (Hologram only, above Character Roster) ─── */}
        {activeMode === "Hologram" && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#11151E]/95 text-[#F4F2EC] p-5">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#F4F2EC]">
                  Tactical Hologram
                </h2>
                <p className="mt-1 text-xs text-[#9CA6BA]">
                  Klik boss untuk menambahkan ke daftar target
                </p>
              </div>
              <span className="rounded-md border border-[#E5B95C]/30 bg-[#E5B95C]/10 px-2.5 py-1 text-[11px] font-semibold text-[#E5B95C] tabular-nums">
                {selectedBosses.length} Target
              </span>
            </div>

            <div className="space-y-5">
              {bossCategories.map((category) => {
                const bossesInCategory = mockBosses.filter((b) => b.category === category);
                return (
                  <div key={category}>
                    <h3 className="mb-3 border-b border-white/[0.08] pb-2 text-xs font-semibold text-[#9CA6BA]">
                      {category}
                    </h3>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
                      {bossesInCategory.map((boss) => (
                        <BossIcon
                          key={boss.id}
                          boss={boss}
                          isSelected={selectedBossIds.has(boss.id)}
                          onClick={() => handleAddBoss(boss)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ─── CHARACTER ROSTER ─── */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#11151E]/95 text-[#F4F2EC] p-5">
          <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-[#F4F2EC]">
                Character Roster
              </h2>
              <p className="mt-1 text-xs text-[#9CA6BA]">
                {activeTeamIndex !== null
                  ? <>
                    Menambahkan ke <span className="font-semibold text-[#2DD4BF]">Tim {activeTeamIndex + 1}</span> — klik karakter untuk memilih
                  </>
                  : "Pilih tim di bawah terlebih dahulu"
                }
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activeTeamIndex === null && (
                <span className="flex items-center gap-1 rounded-md border border-[#E5B95C]/30 bg-[#E5B95C]/10 px-2.5 py-1 text-[11px] font-semibold text-[#E5B95C]">
                  <MousePointerClick className="h-3 w-3" />
                  Pilih tim dulu
                </span>
              )}
              {(activeMode === "ToA" || activeMode === "Matrix") && (
                <span className="rounded-md border border-white/[0.1] bg-[#090B10] px-2.5 py-1 text-[11px] font-semibold text-[#F4F2EC] tabular-nums">
                  Max Vigor: {vigorConfig.max}
                </span>
              )}
            </div>
          </div>

          {/* Elements Filter Tabs */}
          <div className="mb-6 flex flex-wrap gap-2">
            {["All", "Electro", "Havoc", "Spectro", "Fusion", "Aero", "Glacio"].map((el) => (
              <button
                key={el}
                type="button"
                onClick={() => setActiveFilter(el)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-150 border cursor-pointer ${activeFilter === el
                  ? "bg-[#E5B95C] text-[#090B10] border-[#E5B95C]"
                  : "bg-[#090B10] hover:bg-[#181E2B] text-[#9CA6BA] hover:text-[#F4F2EC] border-white/[0.08]"
                  }`}
              >
                {el !== "All" && <ElementEmblem element={el} className="h-3.5 w-3.5" />}
                <span>{el === "All" ? "Semua" : el}</span>
              </button>
            ))}
          </div>

          <div className={`grid grid-cols-4 gap-2 sm:grid-cols-7 md:grid-cols-10 lg:grid-cols-12 ${activeTeamIndex === null ? "pointer-events-none opacity-40" : ""
            }`}>
            {characters
              .filter(char => activeFilter === "All" || char.sonata === activeFilter)
              .map((char) => {
                const vigor = getRemainingVigor(char.id);
                const isDisabled = disabledSet.has(char.id) || !activeTeamHasRoom;
                const inTeam = charsInActiveTeam.has(char.id);
                return (
                  <CharacterIcon
                    key={char.id}
                    char={char}
                    vigor={vigor}
                    maxVigor={vigorConfig.max}
                    disabled={isDisabled}
                    alreadyInTeam={inTeam}
                    showVigor={activeMode === "ToA" || activeMode === "Matrix"}
                    onClick={() => handleAddCharacter(char)}
                  />
                );
              })}
          </div>
        </section>

        {/* ─── TARGET BOSS HOLOGRAM (Hologram only) ─── */}
        {activeMode === "Hologram" && selectedBosses.length > 0 && (
          <section className="rounded-2xl border border-[#E5B95C]/25 bg-[#11151E]/95 p-5">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#F4F2EC]">
                  Target Boss Hologram
                </h2>
                <p className="mt-1 text-xs text-[#9CA6BA]">
                  Daftar boss yang akan ditantang
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-white/10 bg-[#090B10] px-2.5 py-1 text-[11px] font-semibold text-[#E5B95C]">
                  {selectedBosses.length} Boss
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedBosses([])}
                  className="flex items-center gap-1 rounded-md bg-red-950/40 px-2.5 py-1 text-[11px] font-semibold text-red-400 transition-all duration-200 hover:bg-red-950/70 hover:text-red-300"
                >
                  <X className="h-3 w-3" />
                  Hapus Semua
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {selectedBosses.map((boss, idx) => (
                <SelectedBossItem
                  key={`${boss.id}-${idx}`}
                  boss={boss}
                  onRemove={() => handleRemoveBoss(idx)}
                />
              ))}
            </div>
          </section>
        )}

        {/* ─── TEAMS & SCORES ─── */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#11151E]/95 text-[#F4F2EC] p-4 sm:p-5">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#F4F2EC]">
                Teams &amp; Scores
              </h2>
              <p className="mt-1 text-xs text-[#9CA6BA]">
                Klik karakter di slot untuk menghapusnya
              </p>
            </div>
            <span className="rounded-md border border-white/10 bg-[#090B10] px-2.5 py-1 text-[11px] font-semibold text-[#9CA6BA]">
              {teams.length} Tim
            </span>
          </div>

          <div className="space-y-3">
            {teams.map((row, ri) => (
              <TeamRowComponent
                key={row.id}
                row={row}
                index={ri}
                isActive={activeTeamIndex === ri}
                onSelect={() => setActiveTeamIndex(activeTeamIndex === ri ? null : ri)}
                onRemoveChar={(si) => handleRemoveCharacter(ri, si)}
                onDeleteRow={() => deleteRow(ri)}
              />
            ))}
          </div>

          {/* Add Team — Matrix only */}
          {activeMode === "Matrix" && (
            <button
              type="button"
              onClick={addRow}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 py-3 text-sm font-semibold text-[#9CA6BA] transition-all duration-200 hover:border-[#2DD4BF]/50 hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF]"
            >
              <Plus className="h-4 w-4" />
              Tambah Tim
            </button>
          )}
        </section>

        <CheckoutFormSection
          idPrefix="plan"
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

        {/* ─── STICKY FOOTER NAVIGASI PESANAN ─── */}
      </div>

      <div className="fixed bottom-0 left-0 w-full z-50 border-t border-white/[0.1] bg-[#0D1119]/95 backdrop-blur-md py-2.5 sm:py-3.5">
        <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6">
          <div className="flex flex-col min-w-0">
            <span className="text-[#9CA6BA] text-[11px] sm:text-xs font-medium truncate">
              <span className="hidden sm:inline">Paket: </span>
              <span className="font-semibold text-[#F4F2EC]">{activeMode} {activeMode === "Hologram" && selectedBosses.length > 0 ? `(${selectedBosses.length})` : ""}</span>
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="hidden sm:inline text-[#9CA6BA] text-xs">Total:</span>
              <span className="text-[#E5B95C] text-base sm:text-xl font-bold font-mono tracking-tight tabular-nums whitespace-nowrap">
                {formatRupiah(finalPayablePrice)}
              </span>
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
              onClick={handleAddEndgameToCart}
              aria-label="Tambah ke Keranjang"
              className="rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-[#F4F2EC] font-semibold px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Keranjang</span>
            </button>

            <button
              type="button"
              onClick={handleCheckout}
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
      {isConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-800 px-6 py-4 flex items-center justify-between">
              <h3 id="plan-confirm-title" className="text-lg font-bold text-white flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                KONFIRMASI ORDER
              </h3>
              <button type="button" aria-label="Tutup konfirmasi order" onClick={() => setIsConfirmOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Order Summary */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Ringkasan Pesanan</h4>
                <div className="rounded-lg border border-slate-200 bg-slate-50 divide-y divide-slate-200">
                  {orderSummaryItems.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-sm text-slate-600">{item.label}</span>
                      <span className="text-sm font-semibold text-slate-800">{item.detail}</span>
                    </div>
                  ))}
                  {activePromoCode && activePromoDiscount > 0 && (
                    <div className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-sm text-emerald-700 font-medium">Promo ({activePromoCode})</span>
                      <span className="text-sm font-bold text-emerald-600">
                        -{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(activePromoDiscount)}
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
                <span className="text-xl font-bold text-blue-700">{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(finalPayablePrice)}</span>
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
                  className="flex-1 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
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

export default function PlannerClient({ priceOverrides }: { priceOverrides?: PriceOverrideMap }) {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
        Loading...
      </div>
    }>
      <PlannerContent priceOverrides={priceOverrides} />
    </Suspense>
  );
}
