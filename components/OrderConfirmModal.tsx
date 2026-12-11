"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ShoppingCart, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";

export interface OrderSummaryRow {
  label: string;
  detail: string;
  accent?: "gold" | "teal";
}

export default function OrderConfirmModal({
  open,
  titleId,
  rows,
  promoCode,
  promoDiscount = 0,
  paymentMethod,
  finalPayablePrice,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  open: boolean;
  titleId: string;
  rows: OrderSummaryRow[];
  promoCode?: string;
  promoDiscount?: number;
  paymentMethod: string;
  finalPayablePrice: number;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#11151E] text-[#F4F2EC] shadow-2xl shadow-black/60 overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#090B10] border-b border-white/[0.08] px-6 py-4 flex items-center justify-between">
              <h3 id={titleId} className="text-base font-bold text-[#F4F2EC] flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#E5B95C]" />
                Konfirmasi Pesanan
              </h3>
              <button
                type="button"
                aria-label="Tutup konfirmasi order"
                disabled={isSubmitting}
                onClick={onClose}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9CA6BA] hover:bg-white/[0.06] hover:text-[#F4F2EC] transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA6BA]">
                  Ringkasan Pesanan
                </h4>
                <div className="rounded-xl border border-white/[0.08] bg-[#090B10]/80 divide-y divide-white/[0.06]">
                  {rows.map((row, idx) => (
                    <div
                      key={`${row.label}-${idx}`}
                      className="flex items-center justify-between px-4 py-2.5 gap-3"
                    >
                      <span className="text-xs sm:text-sm text-[#9CA6BA]">{row.label}</span>
                      <span
                        className={`text-xs sm:text-sm font-semibold text-right ${
                          row.accent === "gold"
                            ? "text-[#E5B95C]"
                            : row.accent === "teal"
                              ? "text-[#2DD4BF]"
                              : "text-[#F4F2EC]"
                        }`}
                      >
                        {row.detail}
                      </span>
                    </div>
                  ))}
                  {promoCode && promoDiscount > 0 && (
                    <div className="flex items-center justify-between px-4 py-2.5 gap-3">
                      <span className="text-xs sm:text-sm text-[#2DD4BF] font-medium">
                        Promo ({promoCode})
                      </span>
                      <span className="text-xs sm:text-sm font-bold font-mono text-[#2DD4BF] tabular-nums">
                        -{formatRupiah(promoDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between px-4 py-2.5 gap-3">
                    <span className="text-xs sm:text-sm text-[#9CA6BA]">Metode Pembayaran</span>
                    <span className="text-xs sm:text-sm font-semibold text-[#E5B95C]">
                      {paymentMethod}
                    </span>
                  </div>
                </div>
              </div>

              {/* Total */}
              <div className="flex items-center justify-between rounded-xl border border-[#E5B95C]/30 bg-[#E5B95C]/[0.08] px-4 py-3.5">
                <span className="text-sm font-semibold text-[#F4F2EC]">Total Pembayaran</span>
                <span className="text-xl font-bold font-mono text-[#E5B95C] tabular-nums">
                  {formatRupiah(finalPayablePrice)}
                </span>
              </div>

              {/* T&C Note */}
              <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#090B10]/70 px-4 py-3">
                <AlertTriangle className="h-4 w-4 text-[#E5B95C] mt-0.5 shrink-0" />
                <p className="text-xs text-[#9CA6BA] leading-relaxed">
                  Dengan menekan &quot;Beli Sekarang&quot;, Anda menyetujui{" "}
                  <Link
                    href="/syarat-ketentuan"
                    target="_blank"
                    className="font-semibold text-[#F4F2EC] underline hover:text-[#E5B95C]"
                  >
                    Syarat &amp; Ketentuan
                  </Link>{" "}
                  Apiao Boost. Proses joki dimulai setelah pembayaran berhasil dikonfirmasi.
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="flex-1 min-h-[46px] rounded-xl border border-white/[0.12] bg-[#181E2B] py-3 text-sm font-semibold text-[#F4F2EC] hover:border-white/25 transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-40"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={isSubmitting}
                  className="flex-1 min-h-[46px] rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] py-3 text-sm font-bold text-[#090B10] transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <span className="inline-block h-4 w-4 border-2 border-[#090B10]/30 border-t-[#090B10] rounded-full animate-spin" />
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4" />
                      Beli Sekarang
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
