import prisma from "@/lib/prisma";
import { getServicePriceOverrides } from "@/lib/pricing-server";
import DashboardClient, { type DashboardStatsDTO } from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [categories, characters, priceOverrides, totalCompletedOrders, completedThisMonth, ratingAgg] =
    await Promise.all([
      prisma.questCategory.findMany({
        include: {
          quests: {
            orderBy: { sequenceOrder: "asc" },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.character.findMany({
        select: { id: true, name: true, element: true, rarity: true },
        orderBy: [{ element: "asc" }, { rarity: "desc" }, { name: "asc" }],
      }),
      getServicePriceOverrides(),
      prisma.order.count({ where: { status: "COMPLETED" } }),
      prisma.order.count({
        where: {
          status: "COMPLETED",
          completedAt: { gte: startOfMonth },
        },
      }),
      prisma.order.aggregate({
        where: { status: "COMPLETED", rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

  const stats: DashboardStatsDTO = {
    totalCompletedOrders,
    completedThisMonth,
    avgRating: ratingAgg._avg.rating ?? null,
    ratingCount: ratingAgg._count.rating,
  };

  return (
    <DashboardClient
      dbCategories={categories}
      dbCharacters={characters}
      priceOverrides={priceOverrides}
      stats={stats}
    />
  );
}
