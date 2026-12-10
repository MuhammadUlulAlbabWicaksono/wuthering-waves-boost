import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { toWhatsAppLink } from "@/lib/discord";
import { extractServiceItemsFromOrder } from "@/lib/order-summary";
import { isOrderStatus } from "@/lib/pricing";
import AdminOrdersClient, {
  AdminUnauthorizedView,
  type AdminBoosterOption,
  type AdminOrderRow,
} from "./AdminOrdersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Admin Pesanan | Apiao Boost",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 25;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email ?? null;

  if (!email || !isAdminEmail(email)) {
    return <AdminUnauthorizedView signedInEmail={email} />;
  }

  const sp = await searchParams;
  const query = String(sp.q ?? "").trim();
  const statusParam = String(sp.status ?? "ALL").trim().toUpperCase();
  const activeStatus = statusParam !== "ALL" && isOrderStatus(statusParam) ? statusParam : "ALL";
  const parsedPage = Math.trunc(Number(sp.page ?? 1));
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const where: Prisma.OrderWhereInput = {
    ...(activeStatus !== "ALL" ? { status: activeStatus } : {}),
    ...(query
      ? {
          OR: [
            { id: { contains: query, mode: "insensitive" } },
            { contactWhatsapp: { contains: query, mode: "insensitive" } },
            { gameEmail: { contains: query, mode: "insensitive" } },
            { userEmail: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [totalFiltered, dbOrders, statusCountsRaw, boostersDb] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        items: {
          include: {
            quest: { select: { name: true, region: true } },
          },
        },
        assignedBooster: { select: { id: true, name: true } },
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.booster.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      select: { id: true, name: true, discordTag: true, whatsapp: true, specialty: true, isActive: true },
    }),
  ]);

  const statusCounts: Record<string, number> = {};
  let totalAll = 0;
  for (const row of statusCountsRaw) {
    statusCounts[row.status] = row._count._all;
    totalAll += row._count._all;
  }

  const rows: AdminOrderRow[] = dbOrders.map((o) => ({
    id: o.id,
    status: o.status,
    progress: o.progress,
    totalAmount: o.totalAmount,
    discountAmount: o.discountAmount,
    paymentMethod: o.paymentMethod,
    loginMethod: o.loginMethod,
    gameEmail: o.gameEmail,
    userEmail: o.userEmail,
    gameServer: o.gameServer,
    contactWhatsapp: o.contactWhatsapp,
    whatsappUrl: toWhatsAppLink(o.contactWhatsapp),
    customerNote: o.customerNote,
    proofImageUrl: o.proofImageUrl,
    rating: o.rating,
    assignedBoosterId: o.assignedBoosterId,
    createdAtIso: o.createdAt.toISOString(),
    serviceItems: extractServiceItemsFromOrder(o.metadata, o.items),
  }));

  const boosters: AdminBoosterOption[] = boostersDb;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

  return (
    <AdminOrdersClient
      orders={rows}
      boosters={boosters}
      adminEmail={email}
      initialQuery={query}
      activeStatus={activeStatus}
      page={page}
      totalPages={totalPages}
      totalFiltered={totalFiltered}
      totalAll={totalAll}
      statusCounts={statusCounts}
    />
  );
}
