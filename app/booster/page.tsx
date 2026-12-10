import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser, getBoosterSession } from "@/lib/auth";
import { extractServiceItemsFromOrder } from "@/lib/order-summary";
import BoosterPortalClient, {
  BoosterUnauthorizedView,
  type BoosterAssignedOrderRow,
} from "./BoosterPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portal Booster | Apiao Boost",
  robots: { index: false, follow: false },
};

export default async function BoosterPortalPage() {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return <BoosterUnauthorizedView mode="unauthenticated" />;
  }

  const boosterSession = await getBoosterSession();
  if (!boosterSession) {
    return (
      <BoosterUnauthorizedView
        mode="not_linked"
        signedInEmail={authUser.email}
        currentRole={authUser.role}
      />
    );
  }

  // Isolasi ketat: HANYA ambil pesanan yang ditugaskan ke booster ini dan sudah dibayar
  const dbOrders = await prisma.order.findMany({
    where: {
      assignedBoosterId: boosterSession.booster.id,
      status: { in: ["PAID", "PROCESSING", "COMPLETED"] },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      items: {
        include: {
          quest: { select: { name: true, region: true } },
        },
      },
    },
  });

  const orders: BoosterAssignedOrderRow[] = dbOrders.map((o) => {
    const rawServices = extractServiceItemsFromOrder(o.metadata, o.items);
    return {
      id: o.id,
      status: o.status,
      progress: o.progress,
      loginMethod: o.loginMethod,
      gameEmail: o.gameEmail,
      gameServer: o.gameServer,
      customerNote: o.customerNote,
      proofImageUrl: o.proofImageUrl,
      createdAtIso: o.createdAt.toISOString(),
      services: rawServices.map((s) => ({ label: s.label, detail: s.detail })),
    };
  });

  return (
    <BoosterPortalClient
      boosterName={boosterSession.booster.name}
      specialty={boosterSession.booster.specialty}
      userEmail={boosterSession.user.email}
      orders={orders}
    />
  );
}
