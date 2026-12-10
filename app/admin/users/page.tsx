import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getAdminPageGuard, isAdminEmail } from "@/lib/auth";
import { AdminUnauthorizedView } from "@/app/admin/orders/AdminOrdersClient";
import AdminUsersClient, {
  type AdminBoosterSummary,
  type AdminUserRow,
} from "./AdminUsersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengguna & Role Admin | Apiao Boost",
  robots: { index: false, follow: false },
};

export default async function AdminUsersPage() {
  const guard = await getAdminPageGuard();
  if (!guard.authorized) {
    return <AdminUnauthorizedView signedInEmail={guard.signedInEmail} />;
  }

  const [dbUsers, dbBoosters] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "desc" }, { createdAt: "desc" }],
      take: 200,
      include: {
        _count: { select: { orders: true } },
      },
    }),
    prisma.booster.findMany({
      orderBy: { name: "asc" },
      include: {
        user: { select: { email: true } },
      },
    }),
  ]);

  const users: AdminUserRow[] = dbUsers.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    image: u.image,
    role: u.role,
    isActive: u.isActive,
    boosterId: u.boosterId,
    isBootstrapOwner: isAdminEmail(u.email),
    ordersCount: u._count.orders,
    createdAtIso: u.createdAt.toISOString(),
  }));

  const boosters: AdminBoosterSummary[] = dbBoosters.map((b) => ({
    id: b.id,
    name: b.name,
    specialty: b.specialty,
    isActive: b.isActive,
    linkedUserEmail: b.user?.email ?? null,
  }));

  return (
    <AdminUsersClient
      users={users}
      boosters={boosters}
      adminEmail={guard.user.email}
      currentAdminId={guard.user.id}
    />
  );
}
