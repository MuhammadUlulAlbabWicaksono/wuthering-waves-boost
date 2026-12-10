import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getAdminPageGuard } from "@/lib/auth";
import { getServicePriceRowsForAdmin } from "@/lib/pricing-server";
import { AdminUnauthorizedView } from "@/app/admin/orders/AdminOrdersClient";
import AdminPricingClient, { type AdminQuestPriceRow } from "./AdminPricingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Editor Harga Admin | Apiao Boost",
  robots: { index: false, follow: false },
};

export default async function AdminPricingPage() {
  const guard = await getAdminPageGuard();
  if (!guard.authorized) {
    return <AdminUnauthorizedView signedInEmail={guard.signedInEmail} />;
  }
  const email = guard.user.email;

  const [servicePrices, dbQuests] = await Promise.all([
    getServicePriceRowsForAdmin(),
    prisma.quest.findMany({
      orderBy: [{ priceOverride: "desc" }, { name: "asc" }],
      include: { category: { select: { name: true } } },
    }),
  ]);

  const quests: AdminQuestPriceRow[] = dbQuests.map((q) => ({
    id: q.id,
    name: q.name,
    region: q.region,
    categoryName: q.category?.name ?? q.region ?? "Lainnya",
    flatPrice: q.flatPrice ?? 0,
    priceOverride: q.priceOverride,
  }));

  return <AdminPricingClient servicePrices={servicePrices} quests={quests} adminEmail={email} />;
}
