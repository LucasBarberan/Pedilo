/**
 * Lectura de combos de la tienda (change `contrato-unico-productos`, tareas 3.17 y 3.18).
 *
 * Todo sale de `GET /catalog/combos?scope=pos&channel=WEB` (listado) y `GET /catalog/combos/:id?scope=pos&channel=WEB` (detalle). El Backend ya
 * devuelve solo los combos activos y vendibles en la tienda, con el mismo triple de precio que un producto (`price`, `originalPrice`, `promotions`):
 * acá no se normaliza ni se completa nada.
 */
import { getClientApiBase, runtimeApiBase } from "@/lib/apiBase.client";
import { fetchProductById, type Product } from "@/lib/api/products";
import { fetchCategories } from "@/lib/categories";
import type {
  CatalogCombo,
  CatalogComboChoice,
  CatalogComboDetail,
  CatalogComboInclusion,
  CatalogComboSlot,
} from "@/lib/contract/catalog.contract";

export type Combo = CatalogCombo;
export type ComboDetail = CatalogComboDetail;
export type ComboChoice = CatalogComboChoice;
export type ComboCategoryInclusion = CatalogComboInclusion;
export type ComboSlotExpanded = CatalogComboSlot;

/** Estado de la elección del cliente en un lugar del combo (solo del navegador). */
export type SlotSelection = {
  comboItemId: number;
  slotIndex: number;
  // optionId -> cantidad (0 = no seleccionada, se mantiene la entrada para no perder el "toggle off").
  selectedByGroup: Map<number, Map<number, number>>;
  comment: string;
};

type FetchOptions = {
  baseUrl?: string | null;
  signal?: AbortSignal;
};

/** demo-mode Fase 5: baseUrl explícito (server) > cookie de demo (client) > NEXT_PUBLIC_API_URL. */
function apiBase(baseUrl?: string | null): string | null {
  return (baseUrl ?? getClientApiBase() ?? runtimeApiBase())?.replace(/\/$/, "") ?? null;
}

async function getData<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store", signal });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: T };
    return json?.data ?? null;
  } catch {
    return null;
  }
}

/** Combos de las categorías de combos (las que la tienda muestra como tales), opcionalmente de una sola categoría. */
export async function fetchCombos({ baseUrl, signal, categoryId }: FetchOptions & { categoryId?: string | number } = {}): Promise<Combo[]> {
  const base = apiBase(baseUrl);
  if (!base) return [];

  const [combos, categories] = await Promise.all([
    getData<Combo[]>(`${base}/catalog/combos?scope=pos&channel=WEB`, signal),
    fetchCategories({ baseUrl: base, signal }),
  ]);
  const comboCategoryIds = new Set(categories.filter((c) => c.isComboCategory).map((c) => c.id));

  return (combos ?? []).filter(
    (combo) =>
      combo.categoryId != null &&
      comboCategoryIds.has(combo.categoryId) &&
      (categoryId === undefined || categoryId === null || String(combo.categoryId) === String(categoryId))
  );
}

/** Detalle para armar un combo: sus lugares, el producto principal (con sus modificadores y promos) y los productos elegibles. */
export async function fetchComboDetail(
  comboId: string | number,
  { baseUrl, signal }: FetchOptions = {}
): Promise<{
  combo: ComboDetail | null;
  mainProduct: Product | null;
  inclusionProducts: Record<string, ComboChoice[]>;
}> {
  const empty = { combo: null, mainProduct: null, inclusionProducts: {} };
  const base = apiBase(baseUrl);
  if (!base) return empty;

  const combo = await getData<ComboDetail>(
    `${base}/catalog/combos/${encodeURIComponent(String(comboId))}?scope=pos&channel=WEB&include=inclusionProducts`,
    signal
  );
  if (!combo) return empty;

  const mainItem = combo.items.find((item) => item.isMain);
  const mainProduct = mainItem ? await fetchProductById(mainItem.productId, { baseUrl: base, signal, comboId: combo.id }) : null;

  return { combo, mainProduct, inclusionProducts: combo.inclusionProducts ?? {} };
}
