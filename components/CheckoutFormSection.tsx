"use client";

import { CheckCircle2, CreditCard, Tag, User } from "lucide-react";
import { PAYMENT_METHODS, SERVERS, type PaymentMethod } from "@/lib/pricing";
import { formatRupiah } from "@/lib/format";

export interface CheckoutFormSectionProps {
  idPrefix: "dash" | "plan";
  loginMethod: string;
  onLoginMethodChange: (value: string) => void;
  accountEmail: string;
  onAccountEmailChange: (value: string) => void;
  server: string;
  onServerChange: (value: string) => void;
  contactWhatsapp: string;
  onContactWhatsappChange: (value: string) => void;
  customerNote: string;
  onCustomerNoteChange: (value: string) => void;
  promoInput: string;
  onPromoInputChange: (value: string) => void;
  promoLoading: boolean;
  promoDisabled?: boolean;
  activePromoCode?: string;
  activePromoDiscount: number;
  activePromoDescription?: string | null;
  onApplyPromo: () => void;
  onRemovePromo: () => void;
  paymentMethod: PaymentMethod | "";
  onPaymentMethodChange: (method: PaymentMethod) => void;
}

export default function CheckoutFormSection({
  idPrefix,
  loginMethod,
  onLoginMethodChange,
  accountEmail,
  onAccountEmailChange,
  server,
  onServerChange,
  contactWhatsapp,
  onContactWhatsappChange,
  customerNote,
  onCustomerNoteChange,
  promoInput,
  onPromoInputChange,
  promoLoading,
  promoDisabled = false,
  activePromoCode,
  activePromoDiscount,
  activePromoDescription,
  onApplyPromo,
  onRemovePromo,
  paymentMethod,
  onPaymentMethodChange,
}: CheckoutFormSectionProps) {
  const cardClass =
    "rounded-2xl border border-white/[0.08] bg-[#11151E]/95 text-[#F4F2EC] p-6";

  const headingClass =
    "text-sm font-bold tracking-tight text-[#F4F2EC] flex items-center gap-2";

  return (
    <>
      {/* ─── INFORMASI AKUN & KONTAK ─── */}
      <div className={cardClass}>
        <h2 className={`${headingClass} mb-2`}>
          <User className="h-4 w-4" />
          Informasi Akun &amp; Kontak
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          Kami tidak menyimpan password di website. Tim booster Apiao Boost akan menghubungi Nomor WhatsApp Anda setelah pembayaran lunas untuk koordinasi login / OTP.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${idPrefix}-login-method`} className="block text-xs font-semibold text-slate-100 mb-1.5">
              Metode Login
            </label>
            <select
              id={`${idPrefix}-login-method`}
              value={loginMethod}
              onChange={(e) => onLoginMethodChange(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#090B10] px-3 py-2 text-sm text-[#F4F2EC] focus:outline-none focus:border-[#E5B95C] focus:ring-1 focus:ring-[#E5B95C] transition-colors"
            >
              <option value="Kuro Games">Kuro Games</option>
            </select>
          </div>
          <div>
            <label htmlFor={`${idPrefix}-game-email`} className="block text-xs font-semibold text-slate-100 mb-1.5">
              Email Akun Game <span className="text-red-400">*</span>
            </label>
            <input
              id={`${idPrefix}-game-email`}
              type="email"
              placeholder="email@example.com"
              value={accountEmail}
              onChange={(e) => onAccountEmailChange(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#090B10] px-3 py-2 text-sm text-[#F4F2EC] placeholder:text-[#667085] focus:outline-none focus:border-[#E5B95C] focus:ring-1 focus:ring-[#E5B95C] transition-colors"
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-server`} className="block text-xs font-semibold text-slate-100 mb-1.5">
              Server <span className="text-red-400">*</span>
            </label>
            <select
              id={`${idPrefix}-server`}
              value={server}
              onChange={(e) => onServerChange(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#090B10] px-3 py-2 text-sm text-[#F4F2EC] focus:outline-none focus:border-[#E5B95C] focus:ring-1 focus:ring-[#E5B95C] transition-colors"
            >
              <option value="">Pilih Server...</option>
              {SERVERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${idPrefix}-whatsapp`} className="block text-xs font-semibold text-slate-100 mb-1.5">
              Nomor WhatsApp Aktif <span className="text-red-400">*</span>
            </label>
            <input
              id={`${idPrefix}-whatsapp`}
              type="tel"
              inputMode="tel"
              placeholder="081234567890"
              value={contactWhatsapp}
              onChange={(e) => onContactWhatsappChange(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#090B10] px-3 py-2 text-sm text-[#F4F2EC] placeholder:text-[#667085] focus:outline-none focus:border-[#E5B95C] focus:ring-1 focus:ring-[#E5B95C] transition-colors"
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-note`} className="block text-xs font-semibold text-[#F4F2EC] mb-1.5">
              ID Discord / Catatan Tambahan <span className="text-[#9CA6BA] font-normal">(Opsional)</span>
            </label>
            <input
              id={`${idPrefix}-note`}
              type="text"
              maxLength={300}
              placeholder="Contoh: Discord username / jam online"
              value={customerNote}
              onChange={(e) => onCustomerNoteChange(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#090B10] px-3 py-2 text-sm text-[#F4F2EC] placeholder:text-[#667085] focus:outline-none focus:border-[#E5B95C] focus:ring-1 focus:ring-[#E5B95C] transition-colors"
            />
          </div>
        </div>
      </div>

      {/* ─── KODE PROMO ─── */}
      <div className={cardClass}>
        <h2 className={`${headingClass} mb-3`}>
          <Tag className="h-4 w-4 text-[#E5B95C]" />
          Kode Promo <span className="text-[#9CA6BA] font-normal normal-case tracking-normal text-xs">(Opsional)</span>
        </h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor={`${idPrefix}-promo-code`} className="sr-only">
            Kode Promo
          </label>
          <input
            id={`${idPrefix}-promo-code`}
            type="text"
            autoCapitalize="characters"
            autoCorrect="off"
            value={promoInput}
            onChange={(e) => onPromoInputChange(e.target.value.toUpperCase())}
            placeholder="Masukkan kode promo (contoh: WUWA10)"
            className="flex-1 rounded-lg border border-white/10 bg-[#090B10] px-3.5 py-2.5 text-sm font-mono uppercase text-[#F4F2EC] placeholder:text-[#667085] focus:outline-none focus:border-[#E5B95C] focus:ring-1 focus:ring-[#E5B95C] transition-colors"
          />
          {activePromoCode ? (
            <button
              type="button"
              onClick={onRemovePromo}
              className="rounded-lg border border-red-500/40 bg-red-950/40 px-5 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-950/70 transition-colors"
            >
              Hapus Promo
            </button>
          ) : (
            <button
              type="button"
              disabled={promoLoading || promoDisabled}
              onClick={onApplyPromo}
              className="rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] disabled:opacity-45 text-[#090B10] font-bold px-6 py-2.5 text-sm transition-colors shrink-0 cursor-pointer"
            >
              {promoLoading ? "Memeriksa..." : "Terapkan"}
            </button>
          )}
        </div>
        {activePromoCode && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-3.5 py-2 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Promo <strong className="font-mono">{activePromoCode}</strong> aktif — potongan{" "}
              <strong>{formatRupiah(activePromoDiscount)}</strong>
              {activePromoDescription ? ` (${activePromoDescription})` : ""}
            </span>
          </div>
        )}
      </div>

      {/* ─── METODE PEMBAYARAN ─── */}
      <div className={cardClass}>
        <h2 className={`${headingClass} mb-4`}>
          <CreditCard className="h-4 w-4" />
          Metode Pembayaran
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {PAYMENT_METHODS.map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => onPaymentMethodChange(method)}
              className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-semibold transition-all duration-150 cursor-pointer ${
                paymentMethod === method
                  ? "border-[#E5B95C] bg-[#E5B95C]/12 text-[#E5B95C]"
                  : "border-white/[0.08] bg-[#090B10] text-[#9CA6BA] hover:border-white/[0.2] hover:text-[#F4F2EC]"
              }`}
            >
              <CreditCard className={`h-5 w-5 ${paymentMethod === method ? "text-[#E5B95C]" : "text-[#667085]"}`} />
              {method}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
