"use client";

import { CheckCircle2, ChevronDown, CreditCard, Tag, User } from "lucide-react";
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
    idPrefix === "dash"
      ? "rounded-xl border border-slate-700/60 bg-slate-900/85 shadow-2xl shadow-black/50 text-white backdrop-blur-md p-6"
      : "rounded-2xl border border-slate-700/60 bg-slate-900/85 shadow-2xl shadow-black/50 text-white p-6";

  const headingClass =
    idPrefix === "dash"
      ? "text-xs font-bold uppercase tracking-[0.2em] text-slate-100 flex items-center gap-2"
      : "text-white font-bold tracking-wide flex items-center gap-2 uppercase";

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
            <div className="relative">
              <select
                id={`${idPrefix}-login-method`}
                value={loginMethod}
                onChange={(e) => onLoginMethodChange(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 pr-8 text-sm text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              >
                <option value="Kuro Games">Kuro Games</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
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
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-server`} className="block text-xs font-semibold text-slate-100 mb-1.5">
              Server <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <select
                id={`${idPrefix}-server`}
                value={server}
                onChange={(e) => onServerChange(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 pr-8 text-sm text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              >
                <option value="">Pilih Server...</option>
                {SERVERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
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
              placeholder="081234567890"
              value={contactWhatsapp}
              onChange={(e) => onContactWhatsappChange(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-note`} className="block text-xs font-semibold text-slate-100 mb-1.5">
              ID Discord / Catatan Tambahan <span className="text-slate-400 font-normal">(Opsional)</span>
            </label>
            <input
              id={`${idPrefix}-note`}
              type="text"
              maxLength={300}
              placeholder="Contoh: Discord username / jam online"
              value={customerNote}
              onChange={(e) => onCustomerNoteChange(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* ─── KODE PROMO ─── */}
      <div className={cardClass}>
        <h2 className={`${headingClass} mb-3`}>
          <Tag className="h-4 w-4 text-cyan-400" />
          Kode Promo <span className="text-slate-400 font-normal normal-case tracking-normal text-xs">(Opsional)</span>
        </h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor={`${idPrefix}-promo-code`} className="sr-only">
            Kode Promo
          </label>
          <input
            id={`${idPrefix}-promo-code`}
            type="text"
            value={promoInput}
            onChange={(e) => onPromoInputChange(e.target.value.toUpperCase())}
            placeholder="Masukkan kode promo (contoh: WUWA10)"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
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
              className="rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold px-6 py-2.5 text-sm transition-colors shrink-0"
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
              className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm font-semibold transition-all duration-200 ${
                paymentMethod === method
                  ? "border-blue-500 bg-blue-600/20 text-blue-400 shadow-sm"
                  : "border-slate-700/50 bg-slate-800/80 text-slate-300 hover:border-slate-600 hover:bg-slate-700"
              }`}
            >
              <CreditCard className={`h-6 w-6 ${paymentMethod === method ? "text-blue-500" : "text-slate-400"}`} />
              {method}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
