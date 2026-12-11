import prisma from "@/lib/prisma";
import { extractServiceItemsFromOrder } from "@/lib/order-summary";
import { getServicePriceOverrides } from "@/lib/pricing-server";
import type { PriceOverrideMap } from "@/lib/pricing";
import LandingClient, {
  type PublicPromoDTO,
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
  let activePromo: PublicPromoDTO | null = null;

  try {
    const now = new Date();
    const [completedCount, ratingAgg, recentCompleted, overrides, candidatePromos] =
      await Promise.all([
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
        prisma.promoCode.findMany({
          where: {
            isActive: true,
            validFrom: { lte: now },
            OR: [{ validUntil: null }, { validUntil: { gt: now } }],
          },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            code: true,
            description: true,
            discountType: true,
            discountValue: true,
            maxDiscount: true,
            minOrderAmount: true,
            maxUses: true,
            usedCount: true,
            validUntil: true,
          },
        }),
      ]);

    priceOverrides = overrides;

    const availablePromo = candidatePromos.find(
      (p) => p.maxUses === null || p.usedCount < p.maxUses,
    );
    if (availablePromo) {
      activePromo = {
        code: availablePromo.code,
        description: availablePromo.description,
        discountType: availablePromo.discountType === "FIXED" ? "FIXED" : "PERCENT",
        discountValue: availablePromo.discountValue,
        maxDiscount: availablePromo.maxDiscount,
        minOrderAmount: availablePromo.minOrderAmount,
        remainingUses:
          availablePromo.maxUses !== null
            ? Math.max(availablePromo.maxUses - availablePromo.usedCount, 0)
            : null,
        validUntilIso: availablePromo.validUntil
          ? availablePromo.validUntil.toISOString()
          : null,
      };
    }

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
    console.warn("[HomePage] Gagal memuat data publik landing page:", err);
  }

  return (
    <LandingClient
      stats={stats}
      testimonials={testimonials}
      priceOverrides={priceOverrides}
      activePromo={activePromo}
    />
  );
}
