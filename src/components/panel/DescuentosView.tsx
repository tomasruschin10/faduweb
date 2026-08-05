import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { Loader2, Tag } from "lucide-react";
import { authToken } from "@/stores/authStore";
import Api from "@/services";
import CouponReveal from "@/components/promotions/CouponReveal";

// ── Types ─────────────────────────────────────────────────────────────────────

type Promotion = {
  id: number;
  title: string;
  description: string;
  discount_percentage: number;
  business_name: string;
  url: string | null;
  end_date: string;
  is_featured: boolean;
  image: { url: string } | null;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatEndDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function DescuentosView() {
  const $token = useStore(authToken);

  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!$token) return;
    Api.get<Promotion[]>("/promotions/active")
      .then((data) => setPromotions(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [$token]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
      </div>
    );
  }

  if (promotions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center">
        <Tag className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
        <p className="text-sm font-semibold text-neutral-900">
          No hay descuentos disponibles en este momento.
        </p>
        <p className="mt-1 text-sm text-neutral-500">
          Volvé más tarde para ver las últimas promociones.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {promotions.map((p) => (
        <div
          key={p.id}
          className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-[#EB5E29]/50 hover:shadow-md"
        >
          {/* Image */}
          {p.image?.url ? (
            <div className="h-44 w-full overflow-hidden bg-neutral-100">
              <img
                src={p.image.url}
                alt={p.title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          ) : (
            <div className="flex h-44 w-full items-center justify-center bg-orange-50">
              <span className="text-4xl font-bold text-[#EB5E29]/30">
                {p.business_name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {/* Content */}
          <div className="flex flex-1 flex-col p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
              {p.business_name}
            </p>
            <h3 className="mt-1 font-semibold text-neutral-900 leading-snug">
              {p.title}
            </h3>

            {/* % OFF pill */}
            <div className="mt-3">
              <span className="inline-flex items-center rounded-full bg-green-50 px-3 py-1 text-sm font-bold text-green-700">
                {p.discount_percentage}% OFF
              </span>
            </div>

            {/* Description */}
            {p.description && (
              <p className="mt-3 line-clamp-3 text-sm text-neutral-500 leading-relaxed">
                {p.description}
              </p>
            )}

            {/* End date */}
            {p.end_date && (
              <p className="mt-3 text-xs text-neutral-400">
                Válido hasta {formatEndDate(p.end_date)}
              </p>
            )}

            {/* Coupon reveal — replaces the "Conseguí el código en Muy App" CTA */}
            <div className="mt-auto pt-4">
              <CouponReveal promotionId={p.id} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
