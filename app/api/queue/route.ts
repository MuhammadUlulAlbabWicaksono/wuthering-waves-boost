import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/queue
 * Mengembalikan jumlah pesanan aktif (PAID + PROCESSING) untuk indikator antrean live di WhatsAppWidget.
 */
export async function GET() {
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
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (error) {
    console.error('[/api/queue] Error counting active queue:', error);
    return NextResponse.json({ activeQueueCount: 0 }, { status: 200 });
  }
}
