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

type Advertisement = {
  id: number;
  title: string;
  url: string;
  date_end: string;
  promotion_id: number | null;
  image: { url: string } | null;
  partner: { name: string } | null;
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
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!$token) return;
    Promise.all([
      Api.get<Promotion[]>("/promotions/active").catch(() => []),
      Api.get<Advertisement[]>("/advertisement/all/active").catch(() => []),
    ]).then(([promoData, adData]) => {
      const promos = Array.isArray(promoData) ? promoData : [];
      const promoIds = new Set(promos.map((p) => p.id));
      const filteredAds = (Array.isArray(adData) ? adData : []).filter(
        (a) => !a.promotion_id || !promoIds.has(a.promotion_id),
      );
      setPromotions(promos);
      setAds(filteredAds);
    }).finally(() => setLoading(false));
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
    <div className="space-y-12">
      {/* ── Promociones ───────────────────────────────────────────────────── */}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {promotions.map((p) => (
          <div
            key={p.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-[#EB5E29]/50 hover:shadow-md"
          >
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
            <div className="flex flex-1 flex-col p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                {p.business_name}
              </p>
              <h3 className="mt-1 font-semibold text-neutral-900 leading-snug">
                {p.title}
              </h3>
              <div className="mt-3">
                <span className="inline-flex items-center rounded-full bg-green-50 px-3 py-1 text-sm font-bold text-green-700">
                  {p.discount_percentage}% OFF
                </span>
              </div>
              {p.description && (
                <p className="mt-3 line-clamp-3 text-sm text-neutral-500 leading-relaxed">
                  {p.description}
                </p>
              )}
              {p.end_date && (
                <p className="mt-3 text-xs text-neutral-400">
                  Válido hasta {formatEndDate(p.end_date)}
                </p>
              )}
              <div className="mt-auto pt-4">
                <CouponReveal promotionId={p.id} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Anuncios ──────────────────────────────────────────────────────── */}
      {ads.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-neutral-900 mb-1">Anuncios</h2>
          <p className="text-sm text-neutral-500 mb-6">Marcas y servicios para estudiantes.</p>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {ads.map((a) => (
              <a
                key={a.id}
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-[#EB5E29]/50 hover:shadow-md"
              >
                {a.image?.url ? (
                  <div className="h-44 w-full overflow-hidden bg-neutral-100">
                    <img
                      src={a.image.url}
                      alt={a.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="flex h-44 w-full items-center justify-center bg-orange-50">
                    <span className="text-4xl font-bold text-[#EB5E29]/30">
                      {(a.partner?.name ?? a.title).charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  {a.partner?.name && (
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                      {a.partner.name}
                    </p>
                  )}
                  <h3 className="mt-1 font-semibold text-neutral-900 leading-snug">
                    {a.title}
                  </h3>
                  {a.date_end && (
                    <p className="mt-3 text-xs text-neutral-400">
                      Válido hasta {formatEndDate(a.date_end)}
                    </p>
                  )}
                  <div className="mt-auto pt-5">
                    <span className="block w-full rounded-xl bg-neutral-100 px-4 py-3 text-center text-sm font-semibold text-neutral-700">
                      Ver más →
                    </span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
