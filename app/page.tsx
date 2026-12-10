import prisma from "@/lib/prisma";
import { extractServiceItemsFromOrder } from "@/lib/order-summary";
import { getServicePriceOverrides } from "@/lib/pricing-server";
import type { PriceOverrideMap } from "@/lib/pricing";
import LandingClient, {
  type PublicStatsDTO,
  type PublicTestimonialDTO,
} from "@/components/LandingClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let stats: PublicStatsDTO = {
    totalCompletedOrders: 0,
    avgRating: null,
    ratingCount: 0,
  };
  let testimonials: PublicTestimonialDTO[] = [];
  let priceOverrides: PriceOverrideMap = {};

  try {
    const [completedCount, ratingAgg, recentCompleted, overrides] = await Promise.all([
      prisma.order.count({ where: { status: "COMPLETED" } }),
      prisma.order.aggregate({
        where: { status: "COMPLETED", rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.order.findMany({
        where: {
          status: "COMPLETED",
          OR: [{ rating: { not: null } }, { proofImageUrl: { not: null } }],
        },
        orderBy: [{ completedAt: "desc" }, { updatedAt: "desc" }],
        take: 6,
        select: {
          id: true,
          gameServer: true,
          rating: true,
          reviewText: true,
          proofImageUrl: true,
          completedAt: true,
          updatedAt: true,
          metadata: true,
          items: {
            select: {
              priceAtTimeOfOrder: true,
              quest: { select: { name: true, region: true } },
            },
          },
        },
      }),
      getServicePriceOverrides(),
    ]);

    priceOverrides = overrides;

    stats = {
      totalCompletedOrders: completedCount,
      avgRating: ratingAgg._avg.rating ?? null,
      ratingCount: ratingAgg._count.rating,
    };

    // Strict PII Masking: JANGAN PERNAH kirim email, WhatsApp, catatan, atau full UUID ke Client Component
    testimonials = recentCompleted.map((o) => {
      const services = extractServiceItemsFromOrder(o.metadata, o.items);
      const summary =
        services.length === 0
          ? "Layanan Joki Apiao Boost"
          : services.length === 1
            ? services[0].label
            : `${services[0].label} +${services.length - 1} layanan lainnya`;

      return {
        idShort: o.id.slice(0, 8).toUpperCase(),
        customerMask: `Rover · Server ${o.gameServer || "SEA"}`,
        serviceSummary: summary,
        rating: o.rating,
        reviewText: o.reviewText,
        proofImageUrl: o.proofImageUrl,
        completedAtIso: (o.completedAt ?? o.updatedAt).toISOString(),
      };
    });
  } catch (err) {
    console.warn("[HomePage] Gagal memuat statistik/testimoni publik:", err);
  }

  return (
    <LandingClient
      stats={stats}
      testimonials={testimonials}
      priceOverrides={priceOverrides}
    />
  );
}
