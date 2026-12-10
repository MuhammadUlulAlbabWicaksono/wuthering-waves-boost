import test from "node:test";
import assert from "node:assert/strict";
import {
  MIN_PAYABLE_AMOUNT,
  calculateBuildBreakdown,
  calculateEndgameBreakdown,
  calculateMaintenanceBreakdown,
  calculatePromoDiscount,
  calculateQuestOrderTotals,
  sanitizeBuildConfig,
  sanitizeMaintenanceConfig,
} from "../lib/pricing";

test("Build Karakter: sanitizes inverted ranks & unknown forte and applies ServicePriceConfig overrides", () => {
  const clean = sanitizeBuildConfig({
    resonatorId: "camellya",
    rankFrom: 5,
    rankTo: 2, // inverted -> clamped to 5
    weaponFrom: 1,
    weaponTo: 6,
    weaponConverter: true,
    forte: ["basic", "basic", "hacked_skill"],
    echoBuild: true,
  });

  assert.equal(clean.rankFrom, 5);
  assert.equal(clean.rankTo, 5);
  assert.deepEqual(clean.forte, ["basic"]);

  const base = calculateBuildBreakdown(clean);
  const overridden = calculateBuildBreakdown(clean, { "build.echoBuild": 99_000 });
  assert.ok(base.total > 0);
  assert.equal(overridden.echo, 99_000);
  assert.equal(overridden.total - base.total, 99_000 - base.echo);
});

test("End-Game Planner: computes teams + Hologram bosses with overrides", () => {
  const cfg = {
    mode: "Hologram" as const,
    teams: [["camellya", "shorekeeper", "sanhua"], []],
    bosses: ["crownless", "aix"],
  };

  const base = calculateEndgameBreakdown(cfg);
  assert.equal(base.filledTeams, 1);
  assert.equal(base.bossCount, 2);
  assert.equal(base.total, 100_000 + 2 * 25_000);

  const overridden = calculateEndgameBreakdown(cfg, {
    "endgame.Hologram": 80_000,
    "endgame.hologramBoss": 30_000,
  });
  assert.equal(overridden.total, 80_000 + 2 * 30_000);
});

test("Maintenance Akun: clamps negative/excessive quantity and rejects unknown add-ons", () => {
  const neg = sanitizeMaintenanceConfig({ packageId: "daily", quantity: -9, addonIds: ["fake"] });
  assert.ok(neg);
  assert.equal(neg.quantity, 1);
  assert.deepEqual(neg.addonIds, []);

  const huge = sanitizeMaintenanceConfig({ packageId: "monthly", quantity: 999 });
  assert.ok(huge);
  assert.equal(huge.quantity, 12);

  const breakdown = calculateMaintenanceBreakdown(neg, { "maintenance.daily": 20_000 });
  assert.equal(breakdown.total, 20_000);
});

test("PromoCode discount: respects PERCENT cap and enforces MIN_PAYABLE_AMOUNT floor", () => {
  const pctCapped = calculatePromoDiscount(200_000, {
    discountType: "PERCENT",
    discountValue: 50,
    maxDiscount: 30_000,
  });
  assert.equal(pctCapped, 30_000);

  const hugeFixed = calculatePromoDiscount(5_000, {
    discountType: "FIXED",
    discountValue: 100_000,
    maxDiscount: null,
  });
  assert.equal(5_000 - hugeFixed, MIN_PAYABLE_AMOUNT);
});

test("Quest totals: applies 10% full-category discount when all quests in category are selected", () => {
  const catalog = [
    { id: "q1", name: "Quest A", flatPrice: 10_000, categoryId: "cat-1", categoryName: "Rinascita" },
    { id: "q2", name: "Quest B", flatPrice: 20_000, categoryId: "cat-1", categoryName: "Rinascita" },
  ];

  const partial = calculateQuestOrderTotals(["q1"], catalog);
  assert.equal(partial.totalAmount, 10_000);
  assert.equal(partial.discountedGroupKeys.size, 0);

  const full = calculateQuestOrderTotals(["q1", "q2"], catalog);
  assert.equal(full.totalAmount, 27_000);
  assert.equal(full.discountedGroupKeys.size, 1);
  assert.equal(full.items.every((i) => i.discounted), true);
});
