/**
 * Lectura de productos de la tienda (change `contrato-unico-productos`, tarea 3.17).
 *
 * Todo sale de UN endpoint: `GET /catalog/products?scope=pos&channel=WEB`. Lo que devuelve es el contrato (`lib/contract/catalog.contract.ts`, copia
 * verificada del Backend) y se usa tal cual: sin normalizadores. `price` es el precio final (con lista y promoción), `originalPrice` el tachado y
 * `promotions` las etiquetas; los modificadores traen `priceExtra`, `includedFreeCount` por grupo y `promotions` por opción.
 * Una consulta sin resultados devuelve lista vacía; un error de red o del servidor también (la tienda muestra "sin productos").
 */
import { getClientApiBase, runtimeApiBase } from "@/lib/apiBase.client";
import type {
  CatalogItem,
  CatalogModifierGroup,
  CatalogModifierOption,
  CatalogPage,
  CatalogSimpleItem,
} from "@/lib/contract/catalog.contract";

export type Product = CatalogSimpleItem;
export type ModifierGroup = CatalogModifierGroup;
export type ModifierGroupOption = CatalogModifierOption;

type FetchOptions = {
  baseUrl?: string | null;
  signal?: AbortSignal;
  page?: number;
  limit?: number;
};

type FetchProductByIdOptions = {
  baseUrl?: string | null;
  signal?: AbortSignal;
  /** Se pide como componente de ese combo: manda el canal del combo y se tienen en cuenta sus promociones. */
  comboId?: number | null;
};

/** demo-mode Fase 5: baseUrl explícito (server) > cookie de demo (client) > NEXT_PUBLIC_API_URL. */
function apiBase(baseUrl?: string | null): string | null {
  return (baseUrl ?? getClientApiBase() ?? runtimeApiBase())?.replace(/\/$/, "") ?? null;
}

async function findCatalog(params: Record<string, string>, { baseUrl, signal }: Pick<FetchOptions, "baseUrl" | "signal">): Promise<CatalogItem[]> {
  const base = apiBase(baseUrl);
  if (!base) return [];
  try {
    const search = new URLSearchParams({ scope: "pos", channel: "WEB", ...params });
    const res = await fetch(`${base}/catalog/products?${search}`, { cache: "no-store", signal });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: CatalogPage<CatalogItem> };
    return Array.isArray(json?.data?.items) ? json.data.items : [];
  } catch {
    return [];
  }
}

/** La tienda vende productos de una sola unidad; los estilos con variantes (retail) no se ofrecen acá. */
const onlySimple = (items: CatalogItem[]): Product[] => items.filter((item): item is Product => item.type === "simple");

export async function fetchProductsByCategory(
  categoryId: string | number,
  { baseUrl, signal, page = 1, limit = 20 }: FetchOptions = {}
): Promise<Product[]> {
  return onlySimple(await findCatalog({ categoryId: String(categoryId), page: String(page), limit: String(limit) }, { baseUrl, signal }));
}

/** Un producto con sus modificadores y promociones (`include=modifiers`); `null` si no existe o no se vende en la tienda. */
export async function fetchProductById(
  productId: string | number,
  { baseUrl, signal, comboId }: FetchProductByIdOptions = {}
): Promise<Product | null> {
  const params: Record<string, string> = { id: String(productId), include: "modifiers" };
  if (comboId != null) params.comboId = String(comboId);
  return onlySimple(await findCatalog(params, { baseUrl, signal }))[0] ?? null;
}
