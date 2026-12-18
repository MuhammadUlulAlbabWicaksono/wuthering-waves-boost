"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Star, Send } from "lucide-react";
import { submitOrderReview } from "@/app/actions/reviews";

export default function InvoiceReviewForm({
  orderId,
  reviewToken,
}: {
  orderId: string;
  reviewToken?: string;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 font-medium">
        Terima kasih atas ulasan bintang {rating} Anda untuk Apiao Boost!
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await submitOrderReview({
        orderId,
        rating,
        reviewText,
        reviewToken,
      });
      if (res.success) {
        toast.success(res.message || "Ulasan tersimpan!");
        setSubmitted(true);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-blue-200 bg-white p-6 shadow-md space-y-4">
      <div>
        <h3 className="text-base font-bold text-slate-900">Beri Penilaian Layanan Apiao Boost</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Ulasan Anda membantu Rover lain melihat kualitas pengerjaan asli kami (hanya dapat dikirim 1 kali).
        </p>
      </div>

      <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Pilih rating bintang">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= (hoverRating || rating);
          return (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              aria-label={`${star} bintang`}
              className="p-1 transition-transform hover:scale-110"
            >
              <Star
                className={`h-7 w-7 ${
                  active ? "fill-amber-400 text-amber-400" : "text-slate-300"
                }`}
              />
            </button>
          );
        })}
        <span className="ml-2 text-sm font-bold text-slate-700">{rating}/5</span>
      </div>

      <div>
        <label htmlFor="invoice-review-text" className="block text-xs font-semibold text-slate-700 mb-1.5">
          Komentar Anda <span className="text-slate-400 font-normal">(Opsional, maks. 500 karakter)</span>
        </label>
        <textarea
          id="invoice-review-text"
          rows={3}
          maxLength={500}
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="Ceritakan pengalaman joki Anda (kecepatan, komunikasi, hasil)..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold px-5 py-2.5 text-sm transition-colors"
      >
        <Send className="h-4 w-4" />
        {isPending ? "Mengirim..." : "Kirim Ulasan"}
      </button>
    </form>
  );
}
