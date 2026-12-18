"use client";

import React, { useState, useMemo, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  CheckSquare,
  Square,
  Check,
  Search,
  ListFilter,
} from "lucide-react";
import { useStickyState } from "@/hooks/useStickyState";
import { SUB_REGION_CONFIG, formatRegionName } from "@/lib/data/sub-regions";
import { calculateQuestOrderTotals, type PricedQuestInput } from "@/lib/pricing";
import { formatRupiah } from "@/lib/format";
import { AstriteGlyph } from "@/components/brand/OriginalVisuals";

// ─── Types ───
export interface DbQuestRecord {
  id: string;
  name: string;
  flatPrice: number | null;
  priceOverride?: number | null;
  astriteReward: number;
  isChain: boolean;
  seriesName: string | null;
  categoryId?: string | null;
}

export interface DbQuestCategoryRecord {
  id: string;
  name: string;
  type: string;
  quests: DbQuestRecord[];
}

interface QuestItem {
  id: string;
  name: string;
  flatPrice: number;
  astriteReward: number;
  isChain: boolean;
  seriesName: string | null;
}

interface ChainSeries {
  seriesName: string;
  quests: QuestItem[];
  totalPrice: number;
  totalAstrite: number;
}

interface RegionData {
  region: string;
  singleQuests: QuestItem[];
  chainSeries: ChainSeries[];
  totalQuests: number;
}

/** A leaf in the menu: filterable by selectedRegion (id may be a sub-region id). */
interface MenuLeaf {
  id: string;
  label: string;
  data: RegionData;
}

/** Top-level menu entry. With `subRegions` it acts as an accordion header. */
interface MenuNode extends MenuLeaf {
  subRegions?: MenuLeaf[];
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

interface QuestCatalogUIProps {
  dbCategories: DbQuestCategoryRecord[];
  storageKeyPrefix: string;
  onTotalChange?: (total: number) => void;
  onSelectionChange?: (selectedIds: string[]) => void;
}

// ─── Helpers ───
const EMPTY_ID_LIST: string[] = [];
const serializeIdList = (ids: string[]) => JSON.stringify(ids);
const deserializeIdList = (str: string): string[] => {
  const parsed = JSON.parse(str);
  return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
};

export default function QuestCatalogUI({
  dbCategories,
  storageKeyPrefix,
  onTotalChange,
  onSelectionChange,
}: QuestCatalogUIProps) {
  // ─── Parse dbCategories into RegionData[] ───
  const regionData = useMemo<RegionData[]>(() => {
    const result: RegionData[] = [];

    dbCategories.forEach((cat) => {
      const region = cat.name || "Unknown";
      const singleQuests: QuestItem[] = [];
      const chainMap = new Map<string, QuestItem[]>();

      cat.quests.forEach((q) => {
        const effectivePrice = q.priceOverride ?? q.flatPrice ?? 0;
        const item: QuestItem = {
          id: q.id,
          name: q.name,
          flatPrice: effectivePrice,
          astriteReward: q.astriteReward || 0,
          isChain: q.isChain || false,
          seriesName: q.seriesName || null,
        };

        if (q.isChain) {
          const key = q.seriesName || "Unknown Series";
          const list = chainMap.get(key) || [];
          list.push(item);
          chainMap.set(key, list);
        } else {
          singleQuests.push(item);
        }
      });

      singleQuests.sort((a, b) => a.name.localeCompare(b.name));

      const chainSeries: ChainSeries[] = [];
      for (const [seriesName, seriesQuests] of chainMap) {
        chainSeries.push({
          seriesName,
          quests: seriesQuests.sort((a, b) => a.name.localeCompare(b.name)),
          totalPrice: seriesQuests.reduce((sum, q) => sum + q.flatPrice, 0),
          totalAstrite: seriesQuests.reduce((sum, q) => sum + q.astriteReward, 0),
        });
      }
      chainSeries.sort((a, b) => a.seriesName.localeCompare(b.seriesName));

      result.push({
        region,
        singleQuests,
        chainSeries,
        totalQuests: cat.quests.length,
      });
    });

    // Don't sort result regions alphabetically if we want to preserve category order (like Chapter I, Chapter II)
    // The query in page.tsx already orders by createdAt.
    return result;
  }, [dbCategories]);

  // ─── Menu tree (regions + optional sub-regions) ───
  const menuTree = useMemo<MenuNode[]>(() => {
    return regionData.map((r) => {
      const label = formatRegionName(r.region);
      const subs = SUB_REGION_CONFIG[label];
      if (!subs) return { id: r.region, label, data: r };

      const buckets: MenuLeaf[] = subs.map((s) => ({
        id: `${r.region}::${s.id}`,
        label: s.label,
        data: { region: r.region, singleQuests: [], chainSeries: [], totalQuests: 0 },
      }));
      const bucketFor = (name: string) => {
        const idx = subs.findIndex((s) => s.areas.includes(name));
        return buckets[idx >= 0 ? idx : 0];
      };

      r.singleQuests.forEach((q) => {
        const b = bucketFor(q.name);
        b.data.singleQuests.push(q);
        b.data.totalQuests++;
      });
      r.chainSeries.forEach((s) => {
        const b = bucketFor(s.quests[0]?.name ?? "");
        b.data.chainSeries.push(s);
        b.data.totalQuests += s.quests.length;
      });

      return { id: r.region, label, data: r, subRegions: buckets };
    });
  }, [regionData]);

  const leaves = useMemo<MenuLeaf[]>(
    () => menuTree.flatMap((n) => n.subRegions ?? [n]),
    [menuTree]
  );

  // ─── State ───
  const [selectedRegion, setSelectedRegion] = useStickyState<string>(
    leaves[0]?.id || "",
    `joki_${storageKeyPrefix}_region`
  );
  const [manualToggle, setManualToggle] = useState<{ id: string; open: boolean } | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const activeParentId = useMemo(
    () => menuTree.find((n) => n.subRegions?.some((s) => s.id === selectedRegion))?.id ?? null,
    [menuTree, selectedRegion]
  );

  const expandedRegion = useMemo(() => {
    if (manualToggle) {
      return manualToggle.open ? manualToggle.id : null;
    }
    return activeParentId;
  }, [manualToggle, activeParentId]);

  const [searchQuery, setSearchQuery] = useState("");

  const [selectedIdList, setSelectedIdList] = useStickyState<string[]>(
    EMPTY_ID_LIST,
    `joki_${storageKeyPrefix}_selection_v2`,
    serializeIdList,
    deserializeIdList
  );

  const selectedIds = useMemo(() => new Set(selectedIdList), [selectedIdList]);

  const countSelected = (data: RegionData) =>
    [...data.singleQuests, ...data.chainSeries.flatMap((s) => s.quests)].filter((q) =>
      selectedIds.has(q.id)
    ).length;

  const [expandedSeries, setExpandedSeries] = useState<Set<string>>(new Set());

  // ─── Derived Data ───
  const currentRegion = useMemo(
    () => (leaves.find((l) => l.id === selectedRegion) || leaves[0])?.data,
    [leaves, selectedRegion]
  );

  // Filter by search
  const filteredSingleQuests = useMemo(() => {
    if (!currentRegion) return [];
    if (!searchQuery.trim()) return currentRegion.singleQuests;
    const q = searchQuery.toLowerCase();
    return currentRegion.singleQuests.filter((quest) =>
      quest.name.toLowerCase().includes(q)
    );
  }, [currentRegion, searchQuery]);

  const filteredChainSeries = useMemo(() => {
    if (!currentRegion) return [];
    if (!searchQuery.trim()) return currentRegion.chainSeries;
    const q = searchQuery.toLowerCase();
    return currentRegion.chainSeries.filter(
      (series) =>
        series.seriesName.toLowerCase().includes(q) ||
        series.quests.some((quest) => quest.name.toLowerCase().includes(q))
    );
  }, [currentRegion, searchQuery]);

  // All quest IDs in current region (for "Select All")
  const allIdsInRegion = useMemo(() => {
    if (!currentRegion) return new Set<string>();
    const ids = new Set<string>();
    currentRegion.singleQuests.forEach((q) => ids.add(q.id));
    currentRegion.chainSeries.forEach((s) =>
      s.quests.forEach((q) => ids.add(q.id))
    );
    return ids;
  }, [currentRegion]);

  const selectedInRegionCount = useMemo(() => {
    let count = 0;
    allIdsInRegion.forEach((id) => {
      if (selectedIdList.includes(id)) count++;
    });
    return count;
  }, [allIdsInRegion, selectedIdList]);

  const isAllRegionSelected =
    allIdsInRegion.size > 0 && selectedInRegionCount === allIdsInRegion.size;

  // ─── Total Price Calculation (Single Source of Truth: lib/pricing.ts) ───
  const flatCatalogQuests = useMemo<PricedQuestInput[]>(() => {
    return dbCategories.flatMap((cat) =>
      cat.quests.map((q) => ({
        id: q.id,
        name: q.name,
        flatPrice: q.priceOverride ?? q.flatPrice,
        categoryId: cat.id,
        categoryName: cat.name,
        isChain: q.isChain,
        seriesName: q.seriesName,
      }))
    );
  }, [dbCategories]);

  const totalPrice = useMemo(() => {
    return calculateQuestOrderTotals(selectedIdList, flatCatalogQuests).totalAmount;
  }, [selectedIdList, flatCatalogQuests]);

  // ─── Callbacks to Parent ───
  useEffect(() => {
    if (onTotalChange) onTotalChange(totalPrice);
    if (onSelectionChange) onSelectionChange(selectedIdList);
  }, [totalPrice, selectedIdList, onTotalChange, onSelectionChange]);

  // ─── Handlers ───
  const toggleQuest = (questId: string) => {
    setSelectedIdList((prev) => {
      const next = new Set(prev);
      if (next.has(questId)) next.delete(questId);
      else next.add(questId);
      return Array.from(next);
    });
  };

  const toggleSeries = (series: ChainSeries) => {
    const allSelected = series.quests.every((q) => selectedIds.has(q.id));
    setSelectedIdList((prev) => {
      const next = new Set(prev);
      series.quests.forEach((q) => {
        if (allSelected) next.delete(q.id);
        else next.add(q.id);
      });
      return Array.from(next);
    });
  };

  const toggleSelectAllRegion = () => {
    setSelectedIdList((prev) => {
      const next = new Set(prev);
      if (isAllRegionSelected) {
        allIdsInRegion.forEach((id) => next.delete(id));
      } else {
        allIdsInRegion.forEach((id) => next.add(id));
      }
      return Array.from(next);
    });
  };

  const toggleExpandSeries = (seriesName: string) => {
    setExpandedSeries((prev) => {
      const next = new Set(prev);
      if (next.has(seriesName)) next.delete(seriesName);
      else next.add(seriesName);
      return next;
    });
  };

  const isMapExploration = storageKeyPrefix === "mapExploration";

  if (regionData.length === 0) {
    return (
      <div className="p-8 border border-dashed border-white/[0.12] rounded-xl bg-[#090B10]/60 text-[#9CA6BA] text-center">
        <p>
          {isMapExploration
            ? "Tidak ada area eksplorasi ditemukan di database."
            : "Tidak ada quest ditemukan di database."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
      {/* ─── Master-Detail Layout ─── */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* ─── LEFT: Region Sidebar (Desktop) / Horizontal Tabs (Mobile) ─── */}
        <div className="lg:w-1/4 shrink-0">
          {/* Mobile: Horizontal Scroll Tabs */}
          <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {leaves.map((leaf) => {
              const regionInfo = leaf.data;
              const isActive = leaf.id === selectedRegion;
              const selectedCount = countSelected(regionInfo);
              const parentLabel = formatRegionName(regionInfo.region);
              const mobileLabel = leaf.id.includes("::") ? `${parentLabel} · ${leaf.label}` : leaf.label;

              return (
                <button
                  key={leaf.id}
                  type="button"
                  onClick={() => setSelectedRegion(leaf.id)}
                  className={`shrink-0 min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium border transition-all duration-200 flex items-center cursor-pointer ${isActive
                      ? "bg-[#D1A450] text-[#090B10] font-bold border-[#D1A450] shadow-[0_6px_20px_-8px_rgba(209,164,80,0.5)]"
                      : "bg-[#090B10] border-white/[0.08] text-[#9CA6BA] hover:bg-[#181E2B] hover:text-[#F4F2EC]"
                    }`}
                >
                  <span>{mobileLabel}</span>
                  <div className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                      isActive ? "bg-[#090B10]/20 text-[#090B10]" : "bg-white/[0.08] text-[#C3CBD9]"
                  }`}>
                    {selectedCount > 0 ? `${selectedCount}/${regionInfo?.totalQuests || 0}` : (regionInfo?.totalQuests || 0)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop: Vertical Sidebar */}
          <div className="hidden lg:flex flex-col gap-1.5 rounded-xl border border-white/[0.08] bg-[#090B10]/70 p-2 sticky top-28">
            <div className="px-3 py-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#8591A6] flex items-center gap-1.5">
                <ListFilter className="h-3 w-3" />
                Region
              </span>
            </div>
            {menuTree.map((node) => {
              const hasSubs = !!node.subRegions?.length;
              const isExpanded = hasSubs && expandedRegion === node.id;
              const hasActiveChild = !!node.subRegions?.some((s) => s.id === selectedRegion);
              const isActive = !hasSubs && node.id === selectedRegion;
              const selectedCount = countSelected(node.data);
              const badge = selectedCount > 0 ? `${selectedCount}/${node.data.totalQuests}` : node.data.totalQuests;

              return (
                <div key={node.id} className="flex flex-col gap-1">
                  <button
                    type="button"
                    aria-expanded={hasSubs ? isExpanded : undefined}
                    onClick={() => {
                      if (hasSubs) {
                        setManualToggle({ id: node.id, open: !isExpanded });
                      } else {
                        setManualToggle(null);
                        setSelectedRegion(node.id);
                      }
                    }}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 cursor-pointer ${isActive
                        ? "bg-[#D1A450]/15 text-[#F2D7A4] border border-[#D1A450]/40"
                        : "text-[#9CA6BA] hover:bg-[#181E2B] hover:text-[#F4F2EC] border border-transparent"
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`shrink-0 w-2 h-2 rounded-full transition-colors ${isActive || hasActiveChild ? "bg-[#D1A450]" : "bg-[#8591A6]/50"
                          }`}
                      />
                      <span className="text-left leading-tight">{node.label}</span>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      <div
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                          isActive
                            ? "bg-[#D1A450] text-[#090B10] shadow-sm"
                            : "bg-white/[0.06] text-[#C3CBD9]"
                        }`}
                      >
                        {badge}
                      </div>
                      {hasSubs && (
                        <ChevronDown
                          className="h-4 w-4 text-[#8591A6] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                          style={{ transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)" }}
                        />
                      )}
                    </div>
                  </button>

                  {hasSubs && (
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          key="sub"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: EASE_OUT }}
                          style={{ overflow: "hidden" }}
                        >
                          <div className="ml-4 pl-3 border-l border-white/[0.08] mt-1.5 space-y-1">
                            {node.subRegions!.map((sub) => {
                              const subActive = sub.id === selectedRegion;
                              const subSelected = countSelected(sub.data);
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => {
                                    setManualToggle(null);
                                    setSelectedRegion(sub.id);
                                  }}
                                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer ${subActive
                                      ? "bg-[#D1A450]/15 text-[#F2D7A4] border border-[#D1A450]/40"
                                      : "text-[#9CA6BA] hover:bg-white/[0.05] hover:text-[#F4F2EC] border border-transparent"
                                    }`}
                                >
                                  <span className="text-left leading-tight">{sub.label}</span>
                                  <div
                                    className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                                      subActive
                                        ? "bg-[#D1A450] text-[#090B10] shadow-sm"
                                        : "bg-white/[0.06] text-[#C3CBD9]"
                                    }`}
                                  >
                                    {subSelected > 0 ? `${subSelected}/${sub.data.totalQuests}` : sub.data.totalQuests}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── RIGHT: Content Area (75%) ─── */}
        <div className="lg:w-3/4 flex flex-col gap-4">
          {/* Header: Search + Select All */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search Bar */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8591A6]" />
              <input
                type="text"
                placeholder={isMapExploration ? "Cari area atau sub-region..." : "Cari quest atau series..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/[0.1] bg-[#090B10] pl-10 pr-4 py-2.5 text-sm text-[#F4F2EC] placeholder:text-[#8591A6] focus:outline-none focus:border-[#D1A450] focus:ring-1 focus:ring-[#D1A450] transition-colors"
              />
            </div>

            {/* Select All Button */}
            <button
              type="button"
              onClick={toggleSelectAllRegion}
              className={`flex items-center gap-2 shrink-0 min-h-[44px] rounded-xl border px-4 py-2.5 text-sm font-medium transition-all duration-200 cursor-pointer ${isAllRegionSelected
                  ? "border-[#2DD4BF]/50 bg-[#2DD4BF]/12 text-[#2DD4BF]"
                  : "border-white/[0.1] bg-[#090B10] text-[#C3CBD9] hover:bg-[#181E2B] hover:text-[#F4F2EC]"
                }`}
            >
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isAllRegionSelected
                    ? "bg-[#2DD4BF] border-[#2DD4BF]"
                    : "border-[#8591A6]"
                  }`}
              >
                {isAllRegionSelected && (
                  <Check className="w-3 h-3 text-[#090B10]" />
                )}
              </div>
              <span>Pilih Semua</span>
              <span className="text-xs opacity-75 tabular-nums">
                ({selectedInRegionCount}/{allIdsInRegion.size})
              </span>
              {isAllRegionSelected && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/30">
                  -10%
                </span>
              )}
            </button>
          </div>

          {/* ─── Single Quests / Areas Section ─── */}
          {filteredSingleQuests.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#8591A6]">
                  {isMapExploration ? "Area Eksplorasi" : "Quest Individu"} ({filteredSingleQuests.length})
                </span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <div className="flex flex-col gap-2">
                {filteredSingleQuests.map((quest) => {
                  const isSelected = selectedIds.has(quest.id);
                  return (
                    <button
                      key={quest.id}
                      type="button"
                      onClick={() => toggleQuest(quest.id)}
                      className={`group flex min-h-[48px] items-center justify-between rounded-xl border px-4 py-3 transition-all duration-200 cursor-pointer ${isSelected
                          ? "border-[#D1A450]/55 bg-[#D1A450]/12 text-[#F4F2EC] shadow-[0_0_16px_-6px_rgba(209,164,80,0.3)]"
                          : "border-white/[0.08] bg-[#090B10]/70 text-[#C3CBD9] hover:border-white/[0.18] hover:bg-[#181E2B]"
                        }`}
                    >
                      <div className="flex items-center gap-3 text-left">
                        {isSelected ? (
                          <CheckSquare className="h-5 w-5 shrink-0 text-[#D1A450]" />
                        ) : (
                          <Square className="h-5 w-5 shrink-0 text-[#8591A6] group-hover:text-[#C3CBD9]" />
                        )}
                        <span className="text-sm font-medium">
                          {quest.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        {quest.astriteReward > 0 && (
                          <div className="flex items-center gap-1 bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.08]">
                            <AstriteGlyph className="h-3.5 w-3.5" />
                            <span className="text-xs font-semibold text-[#F4F2EC] tabular-nums">{quest.astriteReward}</span>
                          </div>
                        )}
                        <span
                          className={`text-sm font-semibold tracking-wide font-mono tabular-nums ${isSelected ? "text-[#F2D7A4]" : "text-[#D1A450]"
                            }`}
                        >
                          {formatRupiah(quest.flatPrice)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ─── Chain Series Section ─── */}
          {filteredChainSeries.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#8591A6]">
                  Chain Quest Series ({filteredChainSeries.length})
                </span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <div className="flex flex-col gap-3">
                {filteredChainSeries.map((series) => {
                  const allSeriesSelected = series.quests.every((q) =>
                    selectedIds.has(q.id)
                  );
                  const someSeriesSelected =
                    series.quests.some((q) => selectedIds.has(q.id)) &&
                    !allSeriesSelected;
                  const isExpanded = expandedSeries.has(series.seriesName);

                  return (
                    <div
                      key={series.seriesName}
                      className={`rounded-xl border overflow-hidden transition-all duration-200 ${allSeriesSelected
                          ? "border-[#D1A450]/55 bg-[#D1A450]/10"
                          : someSeriesSelected
                            ? "border-[#D1A450]/30 bg-[#181E2B]/80"
                            : "border-white/[0.08] bg-[#090B10]/70"
                        }`}
                    >
                      {/* Series Header */}
                      <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {/* Master Checkbox */}
                          <button
                            type="button"
                            aria-label={`Pilih semua quest dalam seri ${series.seriesName}`}
                            onClick={() => toggleSeries(series)}
                            className="shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/[0.05] cursor-pointer"
                          >
                            <div
                              className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${allSeriesSelected
                                  ? "bg-[#D1A450] border-[#D1A450]"
                                  : someSeriesSelected
                                    ? "bg-[#D1A450]/45 border-[#D1A450]"
                                    : "border-[#8591A6] hover:border-[#C3CBD9]"
                                }`}
                            >
                              {(allSeriesSelected || someSeriesSelected) && (
                                <Check className="w-3.5 h-3.5 text-[#090B10]" />
                              )}
                            </div>
                          </button>

                          {/* Series Info */}
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-semibold text-[#F4F2EC] truncate">
                              {series.seriesName}
                            </span>
                            <span className="text-xs text-[#9CA6BA]">
                              {series.quests.length} quest dalam seri ini
                            </span>
                          </div>
                        </div>

                        {/* Price + Expand Toggle */}
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-2">
                            {series.totalAstrite > 0 && (
                              <div className="flex items-center gap-1 bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.08]">
                                <AstriteGlyph className="h-3.5 w-3.5" />
                                <span className="text-xs font-semibold text-[#F4F2EC] tabular-nums">{series.totalAstrite}</span>
                              </div>
                            )}
                            <span
                              className={`text-sm font-bold tracking-wide font-mono tabular-nums ${allSeriesSelected
                                  ? "text-[#F2D7A4]"
                                  : "text-[#D1A450]"
                                }`}
                            >
                              {formatRupiah(series.totalPrice)}
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label={isExpanded ? `Tutup daftar ${series.seriesName}` : `Lihat daftar ${series.seriesName}`}
                            onClick={() =>
                              toggleExpandSeries(series.seriesName)
                            }
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-[#9CA6BA]" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-[#9CA6BA]" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Series Expanded Content (Accordion) */}
                      {isExpanded && (
                        <div className="border-t border-white/[0.08] px-4 py-3 flex flex-col gap-1.5 animate-in slide-in-from-top-2 fade-in duration-200">
                          {series.quests.map((quest) => {
                            const isSelected = selectedIds.has(quest.id);
                            return (
                              <button
                                key={quest.id}
                                type="button"
                                onClick={() => toggleQuest(quest.id)}
                                className={`group flex min-h-[44px] items-center justify-between rounded-lg border px-3 py-2 text-sm transition-all duration-150 cursor-pointer ${isSelected
                                    ? "border-[#D1A450]/45 bg-[#D1A450]/12 text-[#F4F2EC]"
                                    : "border-white/[0.06] bg-[#11151E]/60 text-[#9CA6BA] hover:border-white/[0.15] hover:text-[#F4F2EC]"
                                  }`}
                              >
                                <div className="flex items-center gap-2.5 text-left">
                                  {isSelected ? (
                                    <CheckSquare className="h-4 w-4 shrink-0 text-[#D1A450]" />
                                  ) : (
                                    <Square className="h-4 w-4 shrink-0 text-[#8591A6] group-hover:text-[#C3CBD9]" />
                                  )}
                                  <span className="text-sm">{quest.name}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0 ml-2">
                                  {quest.astriteReward > 0 && (
                                    <div className="flex items-center gap-1 bg-white/[0.06] px-1.5 py-0.5 rounded border border-white/[0.08]">
                                      <AstriteGlyph className="h-3 w-3" />
                                      <span className="text-[11px] font-semibold text-[#9CA6BA] tabular-nums">{quest.astriteReward}</span>
                                    </div>
                                  )}
                                  <span
                                    className={`text-xs font-semibold font-mono tabular-nums ${isSelected
                                        ? "text-[#F2D7A4]"
                                        : "text-[#8591A6] group-hover:text-[#C3CBD9]"
                                      }`}
                                  >
                                    {formatRupiah(quest.flatPrice)}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty Search Results */}
          {filteredSingleQuests.length === 0 &&
            filteredChainSeries.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-[#090B10]/60 py-12 text-center">
                <Search className="h-8 w-8 text-[#8591A6] mb-3" />
                <p className="text-sm text-[#9CA6BA]">
                  {isMapExploration
                    ? "Tidak ada area yang cocok dengan pencarian"
                    : "Tidak ada quest yang cocok dengan pencarian"}{" "}
                  <span className="font-semibold text-[#F4F2EC]">
                    &quot;{searchQuery}&quot;
                  </span>
                </p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
