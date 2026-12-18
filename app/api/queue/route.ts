import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { checkRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * GET /api/queue
 * Mengembalikan jumlah pesanan aktif (PAID + PROCESSING) untuk indikator antrean live.
 * Dilindungi rate-limit per IP dan edge cache singkat (15s) agar tidak membebani DB saat lonjakan trafik.
 */
export async function GET(req: Request) {
  const ip = getClientIpFromHeaders(req.headers);
  const rl = await checkRateLimit(`queue:${ip}`, { limit: 60, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { activeQueueCount: 0, message: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': '15' } },
    );
  }

  try {
    const activeQueueCount = await prisma.order.count({
      where: {
        status: { in: ['PAID', 'PROCESSING'] },
      },
    });

    return NextResponse.json(
      { activeQueueCount },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30',
        },
      },
    );
  } catch (error) {
    console.error('[/api/queue] Error counting active queue:', error);
    return NextResponse.json({ activeQueueCount: 0 }, { status: 200 });
  }
}
