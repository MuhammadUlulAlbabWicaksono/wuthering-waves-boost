import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getAdminPageGuard } from "@/lib/auth";
import { AdminUnauthorizedView } from "@/app/admin/orders/AdminOrdersClient";
import AdminPromosClient, { type AdminPromoRow } from "./AdminPromosClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manajemen Kode Promo | Apiao Boost",
  robots: { index: false, follow: false },
};

export default async function AdminPromosPage() {
  const guard = await getAdminPageGuard();
  if (!guard.authorized) {
    return <AdminUnauthorizedView signedInEmail={guard.signedInEmail} />;
  }
  const email = guard.user.email;

  const dbPromos = await prisma.promoCode.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const rows: AdminPromoRow[] = dbPromos.map((p) => ({
    id: p.id,
    code: p.code,
    description: p.description,
    discountType: p.discountType,
    discountValue: p.discountValue,
    maxDiscount: p.maxDiscount,
    minOrderAmount: p.minOrderAmount,
    maxUses: p.maxUses,
    usedCount: p.usedCount,
    validUntilIso: p.validUntil ? p.validUntil.toISOString() : null,
    isActive: p.isActive,
  }));

  return <AdminPromosClient promos={rows} adminEmail={email} />;
}
