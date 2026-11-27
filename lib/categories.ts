// lib/categories.ts
// Categorías de la tienda tal como las entrega el contrato único (`GET /catalog/categories?channel=WEB`): ya vienen ordenadas y con sus
// subcategorías (id, nombre). No se normalizan.
import { getClientApiBase, runtimeApiBase } from "@/lib/apiBase.client";
import type { CatalogCategory, CatalogSubcategory } from "@/lib/contract/catalog.contract";

export type Category = CatalogCategory;
export type Subcategory = CatalogSubcategory;

type FetchCategoriesOptions = {
  baseUrl?: string | null;
  signal?: AbortSignal;
};

export async function fetchCategories({ baseUrl, signal }: FetchCategoriesOptions = {}): Promise<Category[]> {
  // demo-mode Fase 5 (tasks.md 5.5): baseUrl explícito (server) > cookie de demo (client) >
  // NEXT_PUBLIC_API_URL — sin cookie de demo, comportamiento actual sin cambios.
  const base = (baseUrl ?? getClientApiBase() ?? runtimeApiBase())?.replace(/\/$/, "");
  if (!base) return [];

  try {
    const res = await fetch(`${base}/catalog/categories?channel=WEB`, { cache: "no-store", signal });
    if (!res.ok) return [];

    const json = (await res.json()) as { data?: Category[] };
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}
