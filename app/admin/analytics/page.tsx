import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getAdminPageGuard } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { AdminUnauthorizedView } from "@/app/admin/orders/AdminOrdersClient";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Analitik Omzet | Apiao Boost",
  robots: { index: false, follow: false },
};

const PAID_STATUSES = ["PAID", "PROCESSING", "COMPLETED"];
const WIB_DATE_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

function toWibYmd(date: Date): string {
  return WIB_DATE_FMT.format(date);
}

function classifyOrderCategory(metadata: unknown): string {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return "Quest / Eksplorasi Map";
  }
  const t = (metadata as Record<string, unknown>).type;
  if (t === "CHARACTER_BUILD") return "Build Karakter";
  if (t === "ENDGAME_PLANNER") return "End-Game Planner";
  if (t === "MAINTENANCE") return "Maintenance Akun";
  if (t === "MULTI_SERVICE_CART") return "Multi-Service Cart";
  return "Quest / Eksplorasi Map";
}

export default async function AdminAnalyticsPage() {
  const guard = await getAdminPageGuard();
  if (!guard.authorized) {
    return <AdminUnauthorizedView signedInEmail={guard.signedInEmail} />;
  }
  const email = guard.user.email;

  const now = new Date();
  const todayWibYmd = toWibYmd(now);
  const [curYear, curMonth] = todayWibYmd.split("-").map(Number);
  const startOfTodayWib = new Date(`${todayWibYmd}T00:00:00+07:00`);
  const startOfMonthWib = new Date(
    `${curYear}-${String(curMonth).padStart(2, "0")}-01T00:00:00+07:00`,
  );
  const fourteenDaysAgoWib = new Date(startOfTodayWib.getTime() - 13 * 24 * 60 * 60 * 1000);
  const sixMonthDate = new Date(Date.UTC(curYear, curMonth - 1 - 5, 1));
  const sixMonthsStartWib = new Date(
    `${sixMonthDate.getUTCFullYear()}-${String(sixMonthDate.getUTCMonth() + 1).padStart(2, "0")}-01T00:00:00+07:00`,
  );

  // KPI lifetime/harian/bulanan dihitung langsung di PostgreSQL; rincian grafik dibatasi 6 bulan terakhir (WIB)
  const [lifetimeAgg, todayAgg, monthAgg, recentOrders, promos, boosters] = await Promise.all([
    prisma.order.aggregate({
      where: { status: { in: PAID_STATUSES } },
      _sum: { totalAmount: true, discountAmount: true },
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { status: { in: PAID_STATUSES }, createdAt: { gte: startOfTodayWib } },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: { status: { in: PAID_STATUSES }, createdAt: { gte: startOfMonthWib } },
      _sum: { totalAmount: true },
    }),
    prisma.order.findMany({
      where: { status: { in: PAID_STATUSES }, createdAt: { gte: sixMonthsStartWib } },
      select: {
        id: true,
        totalAmount: true,
        status: true,
        createdAt: true,
        metadata: true,
        assignedBooster: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.promoCode.findMany({
      orderBy: { usedCount: "desc" },
      take: 10,
      select: { code: true, usedCount: true, maxUses: true, isActive: true },
    }),
    prisma.booster.findMany({
      select: { id: true, name: true, isActive: true },
    }),
  ]);

  const totalRevenue = lifetimeAgg._sum.totalAmount ?? 0;
  const totalDiscount = lifetimeAgg._sum.discountAmount ?? 0;
  const paidCount = lifetimeAgg._count._all;
  const todayRevenue = todayAgg._sum.totalAmount ?? 0;
  const monthRevenue = monthAgg._sum.totalAmount ?? 0;

  const dailyMap = new Map<string, { label: string; revenue: number; count: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(startOfTodayWib.getTime() - i * 24 * 60 * 60 * 1000);
    const key = toWibYmd(d);
    dailyMap.set(key, {
      label: d.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short" }),
      revenue: 0,
      count: 0,
    });
  }

  const monthlyMap = new Map<string, { label: string; revenue: number; count: number }>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(curYear, curMonth - 1 - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, {
      label: d.toLocaleDateString("id-ID", { timeZone: "UTC", month: "short", year: "numeric" }),
      revenue: 0,
      count: 0,
    });
  }

  const categoryMap = new Map<string, { revenue: number; count: number }>();
  const boosterLoadMap = new Map<string, { name: string; active: number; completed: number; revenue: number }>();
  boosterLoadMap.set("__unassigned__", { name: "Belum Ditugaskan / Owner", active: 0, completed: 0, revenue: 0 });
  for (const b of boosters) {
    boosterLoadMap.set(b.id, { name: b.name, active: 0, completed: 0, revenue: 0 });
  }

  for (const o of recentOrders) {
    const orderWibYmd = toWibYmd(o.createdAt);

    if (o.createdAt >= fourteenDaysAgoWib) {
      const entry = dailyMap.get(orderWibYmd);
      if (entry) {
        entry.revenue += o.totalAmount;
        entry.count += 1;
      }
    }

    const mKey = orderWibYmd.slice(0, 7);
    const mEntry = monthlyMap.get(mKey);
    if (mEntry) {
      mEntry.revenue += o.totalAmount;
      mEntry.count += 1;
    }

    const cat = classifyOrderCategory(o.metadata);
    const prevCat = categoryMap.get(cat) ?? { revenue: 0, count: 0 };
    prevCat.revenue += o.totalAmount;
    prevCat.count += 1;
    categoryMap.set(cat, prevCat);

    const bKey = o.assignedBooster?.id ?? "__unassigned__";
    const bEntry = boosterLoadMap.get(bKey) ?? {
      name: o.assignedBooster?.name ?? "Booster",
      active: 0,
      completed: 0,
      revenue: 0,
    };
    if (o.status === "COMPLETED") bEntry.completed += 1;
    else bEntry.active += 1;
    bEntry.revenue += o.totalAmount;
    boosterLoadMap.set(bKey, bEntry);
  }

  const aov = paidCount > 0 ? Math.round(totalRevenue / paidCount) : 0;
  const dailyRows = Array.from(dailyMap.values());
  const maxDailyRev = Math.max(1, ...dailyRows.map((d) => d.revenue));
  const monthlyRows = Array.from(monthlyMap.values());
  const categoryRows = Array.from(categoryMap.entries()).sort((a, b) => b[1].revenue - a[1].revenue);
  const boosterRows = Array.from(boosterLoadMap.values());

  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-24 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <AdminNav adminEmail={email} />

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Business Intelligence</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Analitik Omzet &amp; Operasional</h1>
          <p className="text-xs text-slate-400 mt-1">
            Dihitung dari pesanan berstatus PAID, PROCESSING, dan COMPLETED.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiCard label="Omzet Hari Ini" value={formatRupiah(todayRevenue)} accent="text-emerald-400" />
          <KpiCard label="Omzet Bulan Ini" value={formatRupiah(monthRevenue)} accent="text-cyan-400" />
          <KpiCard label="Total Omzet" value={formatRupiah(totalRevenue)} accent="text-white" />
          <KpiCard label="Pesanan Lunas" value={paidCount.toLocaleString("id-ID")} accent="text-amber-400" />
          <KpiCard label="Rata-Rata (AOV)" value={formatRupiah(aov)} accent="text-blue-400" />
        </div>

        {/* Daily 14-day Breakdown */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Tren Omzet 14 Hari Terakhir
            </h2>
            <span className="text-xs text-slate-400">Total Diskon Promo: {formatRupiah(totalDiscount)}</span>
          </div>
          <div className="space-y-2">
            {dailyRows.map((d) => {
              const pct = Math.round((d.revenue / maxDailyRev) * 100);
              return (
                <div key={d.label} className="flex items-center gap-3 text-xs">
                  <span className="w-16 text-slate-400 shrink-0">{d.label}</span>
                  <div className="flex-1 h-4 rounded-md bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-md bg-gradient-to-r from-cyan-500 to-emerald-400"
                      style={{ width: `${d.revenue > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                  <span className="w-28 text-right font-semibold text-slate-200 tabular-nums shrink-0">
                    {formatRupiah(d.revenue)}
                  </span>
                  <span className="w-12 text-right text-slate-500 tabular-nums shrink-0">{d.count} ord</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Monthly + Category */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Ringkasan 6 Bulan Terakhir
            </h2>
            <ul className="divide-y divide-slate-800 text-sm">
              {monthlyRows.map((m) => (
                <li key={m.label} className="flex items-center justify-between py-2.5">
                  <span className="text-slate-300">{m.label}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">{m.count} pesanan</span>
                    <span className="font-bold text-white tabular-nums">{formatRupiah(m.revenue)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Performa per Kategori Layanan
            </h2>
            {categoryRows.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada data transaksi lunas.</p>
            ) : (
              <ul className="divide-y divide-slate-800 text-sm">
                {categoryRows.map(([cat, info]) => (
                  <li key={cat} className="flex items-center justify-between py-2.5">
                    <span className="text-slate-200 font-medium">{cat}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-xs text-slate-500">{info.count}×</span>
                      <span className="font-bold text-cyan-300 tabular-nums">{formatRupiah(info.revenue)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Promo & Booster Workload */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Penggunaan Kode Promo
            </h2>
            {promos.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada kode promo dibuat.</p>
            ) : (
              <ul className="divide-y divide-slate-800 text-xs">
                {promos.map((p) => (
                  <li key={p.code} className="flex items-center justify-between py-2.5">
                    <span className="font-mono font-bold text-white">{p.code}</span>
                    <span className="text-slate-300 tabular-nums">
                      {p.usedCount}
                      {p.maxUses !== null ? `/${p.maxUses}` : " pakai"} · {p.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Beban Kerja Booster
            </h2>
            <ul className="divide-y divide-slate-800 text-xs">
              {boosterRows.map((b) => (
                <li key={b.name} className="flex items-center justify-between py-2.5 gap-2">
                  <span className="font-semibold text-slate-200">{b.name}</span>
                  <span className="text-slate-400 tabular-nums">
                    Aktif: <strong className="text-cyan-400">{b.active}</strong> · Selesai:{" "}
                    <strong className="text-emerald-400">{b.completed}</strong> · {formatRupiah(b.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-1">
      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
      <span className={`block text-lg font-extrabold tabular-nums ${accent}`}>{value}</span>
    </div>
  );
}
