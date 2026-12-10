/**
 * Utilitas pemformatan tampilan bersama untuk Apiao Boost (aman untuk Client & Server).
 */

const RUPIAH_FORMATTER = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number): string {
  return RUPIAH_FORMATTER.format(Number.isFinite(value) ? value : 0);
}

export function formatDateId(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function statusPillClass(status: string): string {
  switch (status) {
    case "PAID":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "PROCESSING":
      return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
    case "COMPLETED":
      return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    case "EXPIRED":
    case "FAILED":
      return "bg-red-500/15 text-red-300 border-red-500/30";
    case "PENDING":
    default:
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  }
}
