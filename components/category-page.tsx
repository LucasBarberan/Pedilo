"use client";

import { formatMoney } from "@/lib/money";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import SiteHeader from "@/components/site-header";
import ClosedBanner from "@/components/closed-banner";
import InfoBanner from "@/components/info-banner";
import BlockingLoader from "@/components/blocking-loader";
import { fixImageUrl } from "@/lib/img";
import type { Category } from "@/lib/categories";
import type { Product } from "@/lib/api/products";
import { fetchProductsByCategory } from "@/lib/api/products";
import { isWholesaleMode } from "@/lib/storeMode";
import PromoBanner from "./promo-banner";
import { useRuntime } from "@/components/runtime-provider";

type CategoryPageProps = {
  slug: string;
  category: Category | null;
  initialProducts: Product[];
  apiBase: string | null;
};

const fmtPrice = (n?: number | string | null) => {
  if (n === null || n === undefined) return "-";
  const v = typeof n === "string" ? Number(n) : n;
  return Number.isFinite(v) ? formatMoney(v as number) : "-";
};

export default function CategoryPageClient({
  slug,
  category,
  initialProducts,
  apiBase,
}: CategoryPageProps) {
  const router = useRouter();
  const runtime = useRuntime();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(initialProducts.length === 0 && !!category && !!apiBase);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    const shouldFetch = !!category && initialProducts.length === 0 && !!apiBase;
    if (!shouldFetch) return;

    const controller = new AbortController();
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const data = await fetchProductsByCategory(category!.id, {
          baseUrl: apiBase ?? undefined,
          signal: controller.signal,
        });
        if (!cancelled) setProducts(data);
      } catch {
        if (!cancelled) {
          setProducts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })().catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [category, initialProducts.length, apiBase]);

  const title = useMemo(() => {
    if (category?.name) return category.name.toUpperCase();
    if (slug) return String(slug).replace(/-/g, " ").toUpperCase();
    return "CATEGORIA";
  }, [category, slug]);

  // Agrupar por subcategoría si existe; si no, grupo plano
  const groups = useMemo(() => {
    // En modo wholesale, un producto sin stock ni siquiera se lista — el
    // Backend solo empieza a trackear stock por producto para negocios que
    // realmente lo usan, así que este filtro queda gateado por modo (fuera
    // de wholesale, stock:0 suele significar "no trackeado", no "agotado").
    const list = isWholesaleMode(runtime) ? products.filter((p) => (p.stock ?? 1) > 0) : products;

    if (!list.some((p) => p.subcategoryId !== null)) {
      return [{ key: "no-subcat" as string | number, header: null as null | { title: string }, items: list }];
    }

    // El producto trae el id de su subcategoría; el nombre sale de la lista de categorías.
    const subcategoryName = new Map((category?.subcategories ?? []).map((s) => [s.id, s.name]));
    type G = { key: string | number; header: { title: string }; items: Product[] };
    const map = new Map<string | number, G>();

    for (const p of list) {
      const key = p.subcategoryId ?? -1;
      if (!map.has(key)) {
        map.set(key, {
          key,
          header: { title: key === -1 ? "Otros" : subcategoryName.get(key) ?? "Subcategoría" },
          items: [],
        });
      }
      map.get(key)!.items.push(p);
    }

    // Orden simple por título asc
    return Array.from(map.values()).sort((a, b) =>
      String(a.header.title).localeCompare(String(b.header.title), "es")
    );
  }, [products, runtime, category]);

  const handleCartClick = () => router.push("/carrito");

  return (
    <div className="bg-background">
      <SiteHeader
        showBack
        onBack={() => router.back()}
        onCartClick={handleCartClick}
      />
      <ClosedBanner />
      <InfoBanner />
      <PromoBanner apiBase={apiBase} />
      <div className="mx-auto w-full max-w-6xl px-4 pt-3 pb-2">
        <h2 className="text-2xl font-extrabold uppercase">{title}</h2>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <BlockingLoader open={loading} message="Preparando la carta..." />

        {/* Render por grupos (mismo estilo de cards) */}
        {!loading &&
          groups.map((group) => (
            <div key={String(group.key)} className="col-span-full">
              {group.header && (
                <div className="mb-3">
                  <h3 className="text-base font-extrabold uppercase">
                    {group.header.title}
                  </h3>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {group.items.map((p) => {
                  // `originalPrice` solo viene cuando hay descuento.
                  const showPromo = p.originalPrice !== null;
                  const targetUrl = `/producto/${p.id}`;
                  return (
                    <div
                      key={String(p.id)}
                      data-testid="product-card"
                      onClick={() => router.push(targetUrl)}
                      onMouseEnter={() => router.prefetch(targetUrl)}
                      onTouchStart={() => router.prefetch(targetUrl)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") router.push(targetUrl);
                      }}
                      role="button"
                      tabIndex={0}
                      className="rounded-2xl bg-white/60 ring-1 ring-black/5 shadow-sm p-4 flex gap-3 cursor-pointer hover:shadow-md transition"
                    >
                      {/* 4:3 — mismo ratio que ya usa la página de detalle y en el que
                          se recorta la imagen al subirla en el panel admin, así se
                          muestra tal cual la encuadró quien la cargó, sin recortes
                          adicionales "a ciegas" acá. */}
                      <div className="relative h-24 w-32 rounded-lg overflow-hidden flex-shrink-0">
                        <Image
                          src={fixImageUrl(p.imageUrl ?? undefined) || "/placeholder.svg"}
                          alt={p.name}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                        {p.promotions.length > 0 && (
                          <div className="absolute bottom-1.5 left-1.5 flex flex-col items-start gap-1">
                            {p.promotions.map((promotion) => (
                              <span key={promotion.id} data-testid="promo-badge" className="text-[10px] font-bold bg-green-500 text-white rounded-full px-2 py-0.5 leading-none shadow">
                                {promotion.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="font-extrabold uppercase text-sm sm:text-base break-words">
                          {p.name}
                        </div>
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {p.description ?? ""}
                        </div>

                        <div className="mt-2 flex items-baseline gap-2">
                          {showPromo && (
                            <span data-testid="price-original" className="text-sm text-muted-foreground line-through">
                              {fmtPrice(p.originalPrice)}
                            </span>
                          )}
                          <span data-testid="price-final" className="text-lg font-extrabold text-[var(--brand-color)]">
                            {fmtPrice(p.price)}
                          </span>
                        </div>

                        {isWholesaleMode(runtime) && p.stock !== null && (
                          <div className="mt-1 text-xs font-medium text-muted-foreground">
                            Stock: {p.stock}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

        {!loading && products.length === 0 && (
          <div className="col-span-full p-8 text-center opacity-70">
            No hay productos en esta categoria.
          </div>
        )}
      </div>
    </div>
  );
}
