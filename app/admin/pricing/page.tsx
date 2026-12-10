import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { getServicePriceRowsForAdmin } from "@/lib/pricing-server";
import { AdminUnauthorizedView } from "@/app/admin/orders/AdminOrdersClient";
import AdminPricingClient, { type AdminQuestPriceRow } from "./AdminPricingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Editor Harga Admin | Apiao Boost",
  robots: { index: false, follow: false },
};

export default async function AdminPricingPage() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email ?? null;

  if (!email || !isAdminEmail(email)) {
    return <AdminUnauthorizedView signedInEmail={email} />;
  }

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
