import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import prisma from '@/lib/prisma';
import { getAuthenticatedUser, isAdminEmail } from '@/lib/auth';
import { createReviewToken } from '@/lib/review-token';
import InvoiceReviewForm from '@/components/InvoiceReviewForm';
import InvoiceRestrictedView from '@/components/InvoiceRestrictedView';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  Clock,
  CreditCard,
  ExternalLink,
  ImageIcon,
  Loader2,
  ShoppingCart,
  Skull,
  Sparkles,
  Star,
  Swords,
  TrendingUp,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import CountdownBanner from '@/components/CountdownBanner';
import {
  ENDGAME_MODE_LABELS,
  FORTE_SKILLS,
  MAINTENANCE_ADDONS,
  MAINTENANCE_PACKAGES,
  isEndgameMode,
  rankLevel,
} from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Invoice Pesanan | Apiao Boost',
  description: 'Rincian tagihan dan status pesanan joki Apiao Boost.',
  robots: { index: false, follow: false },
};

/* ─── Order.metadata (Json) → tipe aman untuk dirender ─── */

type BuildMetadata = {
  type: 'CHARACTER_BUILD';
  resonator: { name: string; element: string } | null;
  config: {
    rankFrom: number;
    rankTo: number;
    weaponFrom: number;
    weaponTo: number;
    weaponConverter: boolean;
    forte: string[];
    echoBuild: boolean;
  };
  breakdown: { level: number; forte: number; weapon: number; weaponDiscount: number; echo: number; total: number };
};

type EndgameMetadata = {
  type: 'ENDGAME_PLANNER';
  mode: string;
  teams: { id: string; name: string }[][];
  bosses: { id: string; name: string }[];
  breakdown: {
    base: number;
    filledTeams: number;
    teamCost: number;
    bossCount: number;
    bossCost: number;
    total: number;
  };
};

type MaintenanceMetadata = {
  type: 'MAINTENANCE';
  packageLabel: string;
  addonLabels: string[];
  config: {
    packageId: string;
    addonIds: string[];
    quantity: number;
    serverTimeNote?: string;
  };
  breakdown: {
    packageBase: number;
    quantity: number;
    packageSubtotal: number;
    addonsTotal: number;
    total: number;
  };
};

type SingleServiceMetadata = BuildMetadata | EndgameMetadata | MaintenanceMetadata;

type MultiServiceCartMetadata = {
  type: 'MULTI_SERVICE_CART';
  items: SingleServiceMetadata[];
  questSubtotal: number;
};

type OrderMetadata = SingleServiceMetadata | MultiServiceCartMetadata;

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const named = (v: unknown) => {
  const r = asRecord(v);
  return { id: str(r.id), name: str(r.name) || str(r.id) };
};

function parseSingleMetadata(raw: unknown): SingleServiceMetadata | null {
  const m = asRecord(raw);
  if (m.type === 'CHARACTER_BUILD') {
    const c = asRecord(m.config);
    const b = asRecord(m.breakdown);
    const r = asRecord(m.resonator);
    return {
      type: 'CHARACTER_BUILD',
      resonator: str(r.name) ? { name: str(r.name), element: str(r.element) } : null,
      config: {
        rankFrom: num(c.rankFrom),
        rankTo: num(c.rankTo),
        weaponFrom: num(c.weaponFrom),
        weaponTo: num(c.weaponTo),
        weaponConverter: c.weaponConverter === true,
        forte: Array.isArray(c.forte) ? c.forte.filter((f): f is string => typeof f === 'string') : [],
        echoBuild: c.echoBuild === true,
      },
      breakdown: {
        level: num(b.level),
        forte: num(b.forte),
        weapon: num(b.weapon),
        weaponDiscount: num(b.weaponDiscount),
        echo: num(b.echo),
        total: num(b.total),
      },
    };
  }
  if (m.type === 'ENDGAME_PLANNER') {
    const b = asRecord(m.breakdown);
    return {
      type: 'ENDGAME_PLANNER',
      mode: str(m.mode),
      teams: Array.isArray(m.teams) ? m.teams.map((t) => (Array.isArray(t) ? t.map(named) : [])) : [],
      bosses: Array.isArray(m.bosses) ? m.bosses.map(named) : [],
      breakdown: {
        base: num(b.base),
        filledTeams: num(b.filledTeams),
        teamCost: num(b.teamCost),
        bossCount: num(b.bossCount),
        bossCost: num(b.bossCost),
        total: num(b.total),
      },
    };
  }
  if (m.type === 'MAINTENANCE') {
    const c = asRecord(m.config);
    const b = asRecord(m.breakdown);
    const pkgId = str(c.packageId);
    const pkg = MAINTENANCE_PACKAGES.find((p) => p.id === pkgId);
    const addonIds = Array.isArray(c.addonIds) ? c.addonIds.filter((a): a is string => typeof a === 'string') : [];
    const addonLabels = Array.isArray(m.addonLabels)
      ? m.addonLabels.filter((a): a is string => typeof a === 'string')
      : MAINTENANCE_ADDONS.filter((a) => addonIds.includes(a.id)).map((a) => a.name);

    return {
      type: 'MAINTENANCE',
      packageLabel: str(m.packageLabel) || pkg?.name || 'Maintenance Akun',
      addonLabels,
      config: {
        packageId: pkgId,
        addonIds,
        quantity: Math.max(1, num(c.quantity) || num(b.quantity) || 1),
        serverTimeNote: str(c.serverTimeNote) || undefined,
      },
      breakdown: {
        packageBase: num(b.packageBase),
        quantity: Math.max(1, num(b.quantity) || 1),
        packageSubtotal: num(b.packageSubtotal),
        addonsTotal: num(b.addonsTotal),
        total: num(b.total),
      },
    };
  }
  return null;
}

function parseOrderMetadata(raw: unknown): OrderMetadata | null {
  const m = asRecord(raw);
  if (m.type === 'MULTI_SERVICE_CART' && Array.isArray(m.items)) {
    const parsedItems = m.items
      .map((item) => parseSingleMetadata(item))
      .filter((x): x is SingleServiceMetadata => x !== null);
    return {
      type: 'MULTI_SERVICE_CART',
      items: parsedItems,
      questSubtotal: num(m.questSubtotal),
    };
  }
  return parseSingleMetadata(raw);
}

function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return '***';
  const [local, domain] = email.split('@');
  if (local.length <= 4) {
    return `${local[0]}${'*'.repeat(local.length - 1)}@${domain}`;
  }
  const visibleStart = local.slice(0, 2);
  const visibleEnd = local.slice(-2);
  const masked = '*'.repeat(Math.max(local.length - 4, 4));
  return `${visibleStart}${masked}${visibleEnd}@${domain}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '-';
  if (digits.length <= 6) return `${digits.slice(0, 2)}****`;
  return `${digits.slice(0, 4)}****${digits.slice(-3)}`;
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);
}

function formatDate(date: Date): string {
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type StatusPresentation = {
  badgeLabel: string;
  badgeColor: string;
  bannerBg: string;
  bannerBorder: string;
  iconBg: string;
  titleColor: string;
  subtitleColor: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
};

function getStatusPresentation(status: string, progress: number): StatusPresentation {
  switch (status) {
    case 'PAID':
      return {
        badgeLabel: 'PAYMENT SUCCESS',
        badgeColor: 'bg-emerald-100 text-emerald-700',
        bannerBg: 'bg-emerald-50',
        bannerBorder: 'border-emerald-200',
        iconBg: 'bg-emerald-100',
        titleColor: 'text-emerald-800',
        subtitleColor: 'text-emerald-700',
        title: 'Pembayaran Berhasil!',
        subtitle: 'Tim booster Apiao Boost akan segera menghubungi WhatsApp Anda untuk memulai pengerjaan.',
        icon: <Check className="h-5 w-5 text-emerald-600" />,
      };
    case 'PROCESSING':
      return {
        badgeLabel: `IN PROGRESS (${progress}%)`,
        badgeColor: 'bg-cyan-100 text-cyan-800',
        bannerBg: 'bg-cyan-50',
        bannerBorder: 'border-cyan-200',
        iconBg: 'bg-cyan-100',
        titleColor: 'text-cyan-900',
        subtitleColor: 'text-cyan-700',
        title: `Pesanan Sedang Dikerjakan (${progress}%)`,
        subtitle: 'Akun Anda sedang ditangani oleh booster kami. Mohon tidak login ke dalam game hingga pengerjaan selesai.',
        icon: <Loader2 className="h-5 w-5 text-cyan-700 animate-spin" />,
      };
    case 'COMPLETED':
      return {
        badgeLabel: 'COMPLETED',
        badgeColor: 'bg-blue-100 text-blue-800',
        bannerBg: 'bg-blue-50',
        bannerBorder: 'border-blue-200',
        iconBg: 'bg-blue-100',
        titleColor: 'text-blue-900',
        subtitleColor: 'text-blue-700',
        title: 'Pesanan Selesai!',
        subtitle: 'Seluruh target pesanan Anda telah diselesaikan 100%. Terima kasih telah mempercayai Apiao Boost!',
        icon: <Check className="h-5 w-5 text-blue-700" />,
      };
    case 'EXPIRED':
      return {
        badgeLabel: 'EXPIRED / CANCELLED',
        badgeColor: 'bg-red-100 text-red-700',
        bannerBg: 'bg-red-50',
        bannerBorder: 'border-red-200',
        iconBg: 'bg-red-100',
        titleColor: 'text-red-800',
        subtitleColor: 'text-red-700',
        title: 'Tagihan Kedaluwarsa atau Dibatalkan',
        subtitle: 'Batas waktu pembayaran telah berakhir. Silakan buat pesanan baru melalui halaman katalog.',
        icon: <XCircle className="h-5 w-5 text-red-600" />,
      };
    case 'FAILED':
      return {
        badgeLabel: 'PAYMENT FAILED',
        badgeColor: 'bg-red-100 text-red-700',
        bannerBg: 'bg-red-50',
        bannerBorder: 'border-red-200',
        iconBg: 'bg-red-100',
        titleColor: 'text-red-800',
        subtitleColor: 'text-red-700',
        title: 'Gagal Membuat Sesi Pembayaran',
        subtitle: 'Terjadi kendala saat membuat link pembayaran. Silakan buat pesanan baru.',
        icon: <AlertCircle className="h-5 w-5 text-red-600" />,
      };
    case 'PENDING':
    default:
      return {
        badgeLabel: 'PENDING PAYMENT',
        badgeColor: 'bg-amber-100 text-amber-800',
        bannerBg: 'bg-amber-50',
        bannerBorder: 'border-amber-200',
        iconBg: 'bg-amber-100',
        titleColor: 'text-amber-900',
        subtitleColor: 'text-amber-700',
        title: 'Menunggu Pembayaran',
        subtitle: 'Selesaikan pembayaran sebelum batas waktu berakhir agar pesanan Anda segera diproses.',
        icon: <Clock className="h-5 w-5 text-amber-700" />,
      };
  }
}

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    notFound();
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      promoCode: { select: { code: true } },
      items: {
        include: {
          quest: {
            include: { category: true },
          },
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  // Untuk semua pesanan yang terikat ke akun User (userId != null),
  // hanya pemilik pesanan, Admin, atau Booster yang ditugaskan yang dapat membuka invoice.
  // Pesanan lama tanpa userId tetap dapat diakses publik dengan PII tersensor.
  if (order.userId) {
    const currentUser = await getAuthenticatedUser();
    if (!currentUser) {
      return <InvoiceRestrictedView orderId={order.id} mode="unauthenticated" />;
    }

    const isOwner = currentUser.id === order.userId;
    const isAdmin = currentUser.role === 'ADMIN' || isAdminEmail(currentUser.email);
    const isAssignedBooster =
      (currentUser.role === 'BOOSTER' || currentUser.role === 'ADMIN') &&
      Boolean(order.assignedBoosterId) &&
      currentUser.boosterId === order.assignedBoosterId;

    if (!isOwner && !isAdmin && !isAssignedBooster) {
      return (
        <InvoiceRestrictedView
          orderId={order.id}
          mode="forbidden"
          signedInEmail={currentUser.email}
        />
      );
    }
  }

  const isPending = order.status === 'PENDING';
  const isTerminalFailed = order.status === 'EXPIRED' || order.status === 'FAILED';
  const statusInfo = getStatusPresentation(order.status, order.progress);

  const questsGrouped = order.items.reduce(
    (acc, item) => {
      const categoryName = item.quest.category?.name || item.quest.region || 'Lainnya';
      if (!acc[categoryName]) acc[categoryName] = [];
      acc[categoryName].push(item);
      return acc;
    },
    {} as Record<string, typeof order.items>,
  );

  const metadata = parseOrderMetadata(order.metadata);
  const hasQuestItems = order.items.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 px-4 pt-24 pb-12 lg:px-8 lg:pt-28">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Kembali ke Katalog
          </Link>

          <Link
            href={`/lacak-pesanan?id=${order.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Lacak Status Real-Time
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Status Banner */}
        {!isPending && (
          <div className={`rounded-xl p-4 ${statusInfo.bannerBg} border ${statusInfo.bannerBorder} space-y-3`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${statusInfo.iconBg} shrink-0`}>{statusInfo.icon}</div>
              <div>
                <p className={`text-sm font-bold ${statusInfo.titleColor}`}>{statusInfo.title}</p>
                <p className={`text-xs ${statusInfo.subtitleColor}`}>{statusInfo.subtitle}</p>
              </div>
            </div>
            {(order.status === 'PROCESSING' || order.status === 'COMPLETED') && (
              <div className="pt-1">
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-cyan-600 transition-all"
                    style={{ width: `${order.status === 'COMPLETED' ? 100 : Math.min(100, Math.max(0, order.progress))}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Countdown Timer — ONLY when status is PENDING */}
        {isPending && order.paymentDeadline && <CountdownBanner deadline={order.paymentDeadline} />}

        {/* ─── DETAIL PEMBAYARAN ─── */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden">
          <div className="bg-slate-800 px-6 py-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Detail Pembayaran
            </h2>
          </div>

          <div className="p-6 space-y-5">
            {isPending &&
              (order.paymentUrl ? (
                <a
                  href={order.paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold py-3.5 rounded-xl shadow-md shadow-amber-400/20 transition-all duration-200 text-sm"
                >
                  <CreditCard className="h-5 w-5" />
                  Bayar Tagihan Sekarang
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full flex items-center justify-center gap-2 bg-slate-200 text-slate-500 font-bold py-3.5 rounded-xl cursor-not-allowed text-sm"
                >
                  <CreditCard className="h-5 w-5" />
                  Link Pembayaran Tidak Tersedia
                </button>
              ))}

            {isTerminalFailed && (
              <Link
                href="/dashboard"
                className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 rounded-xl transition-colors text-sm"
              >
                Buat Pesanan Baru
              </Link>
            )}

            {/* Discount & Total Payment */}
            {order.discountAmount > 0 && (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-3 text-sm">
                <span className="font-semibold text-emerald-800">
                  Diskon Kode Promo{order.promoCode?.code ? ` (${order.promoCode.code})` : ''}
                </span>
                <span className="font-bold text-emerald-700 tabular-nums">
                  -{formatRupiah(order.discountAmount)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-5 py-4">
              <span className="text-sm font-semibold text-slate-700">TOTAL TAGIHAN SAH</span>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-blue-700 tabular-nums">{formatRupiah(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* ─── DETAIL PESANAN ─── */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden">
          <div className="bg-slate-800 px-6 py-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Detail Pesanan
            </h2>
          </div>

          <div className="p-6">
            <DetailRow label="No Invoice" value={order.id} />
            <DetailRow label="Tgl Pemesanan" value={formatDate(order.createdAt)} />
            <DetailRow
              label="Status Transaksi"
              value={statusInfo.badgeLabel}
              badge
              badgeColor={statusInfo.badgeColor}
            />
            <DetailRow label="Metode Pembayaran" value={order.paymentMethod || '-'} />
            <DetailRow
              label="ID Game"
              value={`${order.loginMethod || '-'} | ${maskEmail(order.gameEmail)} | ${order.gameServer || '-'}`}
            />
            {order.contactWhatsapp && (
              <DetailRow label="Kontak WhatsApp" value={maskPhone(order.contactWhatsapp)} />
            )}

            <div className="mt-8">
              <h3 className="text-sm font-bold text-slate-800 mb-4 border-b pb-2">Rincian Layanan:</h3>
              <div className="space-y-6">
                {metadata?.type === 'CHARACTER_BUILD' && <BuildDetails data={metadata} />}
                {metadata?.type === 'ENDGAME_PLANNER' && <EndgameDetails data={metadata} />}
                {metadata?.type === 'MAINTENANCE' && <MaintenanceDetails data={metadata} />}
                {metadata?.type === 'MULTI_SERVICE_CART' && (
                  <div className="space-y-6">
                    {metadata.items.map((sub, idx) => (
                      <div key={idx}>
                        {sub.type === 'CHARACTER_BUILD' && <BuildDetails data={sub} />}
                        {sub.type === 'ENDGAME_PLANNER' && <EndgameDetails data={sub} />}
                        {sub.type === 'MAINTENANCE' && <MaintenanceDetails data={sub} />}
                      </div>
                    ))}
                  </div>
                )}

                {Object.entries(questsGrouped).map(([category, items]) => (
                  <div key={category} className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-500 uppercase">{category}</h4>
                    <ul className="space-y-2">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="flex justify-between items-center text-sm border-l-2 border-slate-200 pl-3 py-1"
                        >
                          <span className="text-slate-700">{item.quest.name}</span>
                          <span className="font-medium text-slate-900 tabular-nums">
                            {formatRupiah(item.priceAtTimeOfOrder)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                {!metadata && !hasQuestItems && (
                  <p className="text-sm text-slate-500 italic">Rincian layanan tidak tersedia untuk pesanan ini.</p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ─── BUKTI PENYELESAIAN (Proof of Completion) ─── */}
        {order.proofImageUrl && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden">
            <div className="bg-slate-800 px-6 py-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <ImageIcon className="h-4 w-4" />
                Bukti Penyelesaian Pengerjaan
              </h2>
            </div>
            <div className="p-6">
              <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <Image
                  src={order.proofImageUrl}
                  alt="Bukti penyelesaian pesanan Apiao Boost"
                  fill
                  sizes="(max-width: 768px) 100vw, 768px"
                  className="object-contain"
                />
              </div>
            </div>
          </section>
        )}

        {/* ─── ULASAN PELANGGAN (Hanya untuk COMPLETED) ─── */}
        {order.status === 'COMPLETED' && order.rating === null && (
          <InvoiceReviewForm orderId={order.id} reviewToken={createReviewToken(order.id)} />
        )}

        {order.rating !== null && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-emerald-900">Ulasan Anda</h3>
              <span className="inline-flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: order.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </span>
            </div>
            {order.reviewText && <p className="text-sm text-emerald-800 leading-relaxed">&ldquo;{order.reviewText}&rdquo;</p>}
          </section>
        )}
      </div>
    </div>
  );
}

function ServiceLine({
  icon,
  label,
  detail,
  price,
}: {
  icon: React.ReactNode;
  label: string;
  detail?: React.ReactNode;
  price?: number;
}) {
  return (
    <li className="flex justify-between items-start gap-4 text-sm border-l-2 border-slate-200 pl-3 py-1.5">
      <span className="flex items-start gap-2 min-w-0">
        <span className="mt-0.5 shrink-0 text-slate-400">{icon}</span>
        <span className="min-w-0">
          <span className="block text-slate-700 font-medium">{label}</span>
          {detail && <span className="block text-xs text-slate-500 mt-0.5">{detail}</span>}
        </span>
      </span>
      {price !== undefined && (
        <span className="font-medium text-slate-900 shrink-0 tabular-nums">{formatRupiah(price)}</span>
      )}
    </li>
  );
}

function rankText(from: number, to: number) {
  return `Rank ${from} → ${to} · Lv. ${rankLevel(from) ?? '?'} → ${rankLevel(to) ?? '?'}`;
}

function BuildDetails({ data }: { data: BuildMetadata }) {
  const { config, breakdown, resonator } = data;
  const forteLabels = FORTE_SKILLS.filter((s) => config.forte.includes(s.id)).map((s) => s.label);

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-bold text-slate-500 uppercase">
        Build Karakter{resonator ? ` — ${resonator.name}${resonator.element ? ` (${resonator.element})` : ''}` : ''}
      </h4>
      <ul className="space-y-2">
        {config.rankTo > config.rankFrom && (
          <ServiceLine
            icon={<TrendingUp className="h-4 w-4" />}
            label="Ascension Resonator"
            detail={rankText(config.rankFrom, config.rankTo)}
            price={breakdown.level}
          />
        )}
        {config.weaponTo > config.weaponFrom && (
          <ServiceLine
            icon={<Swords className="h-4 w-4" />}
            label="Weapon Ascension"
            detail={
              <>
                {rankText(config.weaponFrom, config.weaponTo)}
                {breakdown.weaponDiscount > 0 && (
                  <span className="block text-emerald-600">
                    Converter diizinkan (hemat {formatRupiah(breakdown.weaponDiscount)})
                  </span>
                )}
              </>
            }
            price={breakdown.weapon}
          />
        )}
        {forteLabels.length > 0 && (
          <ServiceLine
            icon={<Zap className="h-4 w-4" />}
            label="Forte / Skill Upgrade (Lv. 10)"
            detail={forteLabels.join(', ')}
            price={breakdown.forte}
          />
        )}
        {config.echoBuild && (
          <ServiceLine icon={<Sparkles className="h-4 w-4" />} label="Build Echo Stats" price={breakdown.echo} />
        )}
      </ul>
    </div>
  );
}

function EndgameDetails({ data }: { data: EndgameMetadata }) {
  const { mode, teams, bosses, breakdown } = data;
  const modeLabel = isEndgameMode(mode) ? ENDGAME_MODE_LABELS[mode] : mode;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-bold text-slate-500 uppercase">Joki End-Game — {modeLabel}</h4>
      <ul className="space-y-2">
        <ServiceLine
          icon={<Users className="h-4 w-4" />}
          label={`${breakdown.filledTeams} Tim × ${formatRupiah(breakdown.base)}`}
          detail={
            <span className="block space-y-0.5">
              {teams.map((team, i) => (
                <span key={i} className="block">
                  <span className="font-semibold text-slate-600">Tim {i + 1}:</span>{' '}
                  {team.map((c) => c.name).join(', ')}
                </span>
              ))}
            </span>
          }
          price={breakdown.teamCost}
        />
        {bosses.length > 0 && (
          <ServiceLine
            icon={<Skull className="h-4 w-4" />}
            label={`${bosses.length} Target Boss Hologram`}
            detail={bosses.map((b) => b.name).join(', ')}
            price={breakdown.bossCost}
          />
        )}
      </ul>
    </div>
  );
}

function MaintenanceDetails({ data }: { data: MaintenanceMetadata }) {
  const { packageLabel, addonLabels, config, breakdown } = data;
  const pkg = MAINTENANCE_PACKAGES.find((p) => p.id === config.packageId);
  const totalDays = pkg ? pkg.durationDays * breakdown.quantity : null;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-bold text-slate-500 uppercase">Maintenance Akun — {packageLabel}</h4>
      <ul className="space-y-2">
        <ServiceLine
          icon={<Calendar className="h-4 w-4" />}
          label={`${packageLabel}${breakdown.quantity > 1 ? ` × ${breakdown.quantity}` : ''}`}
          detail={
            <>
              {totalDays ? `${totalDays} hari total pengerjaan` : `${breakdown.quantity} paket`}
              {config.serverTimeNote && (
                <span className="block text-slate-500 mt-0.5">Catatan: {config.serverTimeNote}</span>
              )}
            </>
          }
          price={breakdown.packageSubtotal}
        />
        {addonLabels.length > 0 && (
          <ServiceLine
            icon={<Sparkles className="h-4 w-4" />}
            label={`Add-on Maintenance (${addonLabels.length})`}
            detail={addonLabels.join(', ')}
            price={breakdown.addonsTotal}
          />
        )}
      </ul>
    </div>
  );
}

function DetailRow({
  label,
  value,
  badge = false,
  badgeColor = 'bg-slate-100 text-slate-600',
}: {
  label: string;
  value: string;
  badge?: boolean;
  badgeColor?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between py-3 border-b border-slate-100 last:border-b-0 gap-2">
      <span className="text-sm text-slate-500 shrink-0">{label}</span>
      <div className="text-left sm:text-right">
        {badge ? (
          <span className={`px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wide ${badgeColor}`}>
            {value}
          </span>
        ) : (
          <span className="text-sm font-semibold text-slate-800 break-all">{value}</span>
        )}
      </div>
    </div>
  );
}
