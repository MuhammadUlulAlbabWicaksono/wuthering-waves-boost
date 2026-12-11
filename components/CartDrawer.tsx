"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { signIn, useSession } from "next-auth/react";
import toast from "react-hot-toast";
import {
  ShoppingCart,
  Trash2,
  X,
  Tag,
  CheckCircle2,
  AlertTriangle,
  LogIn,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { clearStickyKeys } from "@/hooks/useStickyState";
import { processCheckout } from "@/app/actions/checkout";
import { validatePromoCodePreview } from "@/app/actions/promo";
import { formatRupiah } from "@/lib/format";

const KIND_BADGE: Record<string, string> = {
  QUEST_BUNDLE: "Quest / Map",
  CHARACTER_BUILD: "Build Karakter",
  ENDGAME_PLANNER: "End-Game",
  MAINTENANCE: "Maintenance",
};

export default function CartDrawer({
  loginMethod,
  accountEmail,
  server,
  contactWhatsapp,
  customerNote,
  paymentMethod,
}: {
  loginMethod: string;
  accountEmail: string;
  server: string;
  contactWhatsapp: string;
  customerNote: string;
  paymentMethod: string;
}) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { status: authStatus } = useSession();
  const { items, removeItem, clearCart, totalEstimated, isOpen, setIsOpen } = useCart();
  const [promoInput, setPromoInput] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountAmount: number;
    subtotalAtCheck: number;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const lockRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !lockRef.current) setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, setIsOpen]);

  const activeDiscount =
    appliedPromo && appliedPromo.subtotalAtCheck === totalEstimated ? appliedPromo.discountAmount : 0;
  const activePromoCode = activeDiscount > 0 && appliedPromo ? appliedPromo.code : undefined;
  const finalTotal = Math.max(0, totalEstimated - activeDiscount);

  const handleApplyPromo = async () => {
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed || totalEstimated <= 0) return;
    setPromoLoading(true);
    try {
      const res = await validatePromoCodePreview(trimmed, totalEstimated);
      if (res.success) {
        setAppliedPromo({
          code: res.code,
          discountAmount: res.discountAmount,
          subtotalAtCheck: totalEstimated,
        });
        toast.success(`Kode ${res.code} diterapkan!`);
      } else {
        setAppliedPromo(null);
        toast.error(res.message);
      }
    } catch {
      toast.error("Gagal memeriksa kode promo.");
    } finally {
      setPromoLoading(false);
    }
  };

  const handleCheckoutCart = async () => {
    if (items.length === 0 || lockRef.current) return;
    if (authStatus !== "authenticated") {
      toast.error("Silakan masuk dengan akun Google terlebih dahulu untuk checkout.");
      signIn("google", { callbackUrl: typeof window !== "undefined" ? window.location.href : "/dashboard" });
      return;
    }
    if (!loginMethod || !accountEmail.trim() || !server || !contactWhatsapp.trim() || !paymentMethod) {
      toast.error("Lengkapi Informasi Akun, Nomor WhatsApp, dan Metode Pembayaran di halaman terlebih dahulu.");
      return;
    }

    lockRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await processCheckout({
        cartItems: items,
        paymentMethod,
        loginMethod,
        gameEmail: accountEmail,
        gameServer: server,
        contactWhatsapp,
        customerNote,
        ...(activePromoCode ? { promoCode: activePromoCode } : {}),
      });

      if (res.success) {
        clearCart();
        clearStickyKeys([
          "joki_build_config_v2",
          "joki_maintenance_config_v1",
          "joki_mapExploration_selection_v2",
          "joki_mainQuest_selection_v2",
          "joki_sideQuest_selection_v2",
          "joki_explorationQuest_selection_v2",
          "joki_companionQuest_selection_v2",
        ]);
        setAppliedPromo(null);
        setPromoInput("");
        setIsOpen(false);
        toast.success(`Checkout keranjang berhasil! Total: ${formatRupiah(res.calculatedTotal)}`);
        router.push(`/invoice/${res.orderId}`);
      } else {
        toast.error(res.message);
      }
    } catch (err) {
      console.error("Failed to checkout cart:", err);
      toast.error("Terjadi kesalahan saat checkout keranjang.");
    } finally {
      lockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !lockRef.current) setIsOpen(false);
          }}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? undefined : { x: "100%" }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            className="w-full max-w-md bg-[#11151E] border-l border-white/[0.1] h-[100dvh] flex flex-col text-[#F4F2EC] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-[#090B10]">
              <h3 id="cart-drawer-title" className="text-base font-bold flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-[#E5B95C]" />
                Keranjang Layanan ({items.length})
              </h3>
              <button
                type="button"
                aria-label="Tutup keranjang"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9CA6BA] hover:text-[#F4F2EC] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/40 py-14 px-4 text-center space-y-2">
              <ShoppingCart className="mx-auto h-9 w-9 text-slate-600" />
              <p className="text-sm font-semibold text-slate-300">Keranjang Masih Kosong</p>
              <p className="text-xs text-slate-400">
                Gabungkan Quest, Build Karakter, Maintenance, dan End-Game dalam satu kali pembayaran (hemat biaya admin).
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-2.5">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="inline-block rounded bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                        {KIND_BADGE[item.kind] ?? item.kind}
                      </span>
                      <p className="text-sm font-semibold text-white break-words">{item.label}</p>
                      <p className="text-xs font-bold text-amber-400 tabular-nums">
                        {formatRupiah(item.estimatedPrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${item.label}`}
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/40 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>

              {/* Promo Input inside Cart */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3.5 space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-cyan-400" />
                  Kode Promo Keranjang
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="WUWA10"
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-mono uppercase text-white focus:outline-none focus:border-cyan-500"
                  />
                  {activePromoCode ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null);
                        setPromoInput("");
                      }}
                      className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs font-semibold text-red-300"
                    >
                      Hapus
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={promoLoading}
                      onClick={handleApplyPromo}
                      className="rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-3.5 py-2 text-xs"
                    >
                      {promoLoading ? "..." : "Pakai"}
                    </button>
                  )}
                </div>
                {activePromoCode && (
                  <p className="text-[11px] text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Promo {activePromoCode} (-{formatRupiah(activeDiscount)})
                  </p>
                )}
              </div>

              {(!accountEmail.trim() || !server || !contactWhatsapp.trim() || !paymentMethod) && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-3 flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Pastikan <strong>Email Akun, Server, Nomor WhatsApp, dan Metode Pembayaran</strong> sudah terisi di halaman sebelum checkout keranjang.
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-white/[0.08] bg-[#090B10] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#9CA6BA]">Estimasi Total ({items.length} layanan)</span>
              <span className="text-xl font-bold font-mono text-[#E5B95C] tabular-nums">{formatRupiah(finalTotal)}</span>
            </div>
            <p className="text-[11px] text-[#9CA6BA]">
              Dengan checkout, Anda menyetujui{" "}
              <Link href="/syarat-ketentuan" target="_blank" className="underline text-[#E5B95C]">
                Syarat &amp; Ketentuan
              </Link>{" "}
              Apiao Boost. Harga final dihitung ulang di server.
            </p>
            {authStatus !== "authenticated" && (
              <div className="rounded-xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.08] px-3 py-2 text-[11px] text-[#C3CBD9] leading-relaxed">
                Wajib masuk dengan akun Google untuk checkout. Isi keranjang Anda tetap tersimpan otomatis di browser.
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="rounded-xl border border-white/[0.12] bg-[#181E2B] hover:border-white/25 px-3.5 py-3 text-xs font-bold text-[#9CA6BA] hover:text-[#F4F2EC] transition-colors active:scale-[0.98] cursor-pointer"
              >
                Kosongkan
              </button>
              {authStatus !== "authenticated" ? (
                <button
                  type="button"
                  onClick={() =>
                    signIn("google", {
                      callbackUrl: typeof window !== "undefined" ? window.location.href : "/dashboard",
                    })
                  }
                  className="flex-1 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] text-[#090B10] font-bold py-3 px-3 text-xs sm:text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="h-4 w-4 shrink-0" />
                  <span>Masuk Google &amp; Checkout</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleCheckoutCart}
                  className="flex-1 rounded-xl bg-[#E5B95C] hover:bg-[#EFC974] disabled:opacity-60 text-[#090B10] font-bold py-3 text-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  {isSubmitting ? "Memproses..." : "Checkout Keranjang"}
                </button>
              )}
            </div>
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
