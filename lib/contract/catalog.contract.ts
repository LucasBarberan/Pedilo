/**
 * Contrato único de productos — forma `scope=pos` (change `contrato-unico-productos`, tarea 1.1).
 *
 * FUENTE ÚNICA de la forma de lectura de venta del catálogo: el Backend la produce (`mappers/catalog.mapper.ts`) y
 * `hamburger-pos` y `Pedilo` copian este archivo (sincronizado y verificado por hash, ver `scripts/verify-contract-manifest.ts`).
 * Los clientes NO normalizan: leen estos tipos tal cual.
 *
 * Reglas (ver `docs/product-contract/README.md`):
 *  - Importes siempre números (nunca texto); lo opcional viene en `null` (nunca `undefined` ni ausente).
 *  - camelCase; nada anidado bajo `template.*`; sin campos duplicados con otro nombre.
 *  - `id` = unidad vendible (la del carrito y las órdenes), `sku` = su código, `templateId` = producto o familia.
 *  - El precio se expresa con tres campos (`CatalogPrice`); el cliente no calcula descuentos ni totales (los totales: `/api/pricing/quote`).
 *
 * La forma `admin` (`scope=admin`) se agrega en la tarea 4.1, con los resultados de la auditoría 0.6.
 */

/** Precio de una unidad vendible: final, con lista de precios y promoción ya aplicadas. */
export interface CatalogPrice {
  /** Precio final que se muestra y se usa para agregar al carrito. */
  price: number;
  /** Precio antes del descuento; solo si el precio resuelto es menor que el del SKU, si no `null`. */
  originalPrice: number | null;
  /** Texto de la promoción ("-10%", "2x1", "Pack"); `null` si no hay. */
  promoLabel: string | null;
}

export type CatalogPricingMode = 'FIXED_PRICE' | 'PER_WEIGHT';

/** Una opción de un grupo de modificadores. `id` es el id de la OPCIÓN (el que se manda en `options: [{ id }]` al cotizar y crear la orden). */
export interface CatalogModifierOption {
  id: number;
  name: string;
  priceExtra: number;
  isDefault: boolean;
  /** Tope de unidades de esta opción (stepper); `null` = sin tope. */
  maxQuantity: number | null;
  /** Texto de la promoción que esta opción activa (Pedilo la destaca); `null` si no activa ninguna. */
  promoLabel: string | null;
}

export interface CatalogModifierGroup {
  id: number;
  name: string;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  /** El grupo admite elegir cantidad por opción (stepper), no solo marcar. */
  allowsQuantity: boolean;
  /** Unidades de este grupo que el producto incluye sin cargo (las de menor recargo); 0 si no hay. */
  includedFreeCount: number;
  options: CatalogModifierOption[];
}

/** Producto de una sola unidad vendible (restaurante, kiosco, producto sin variantes). */
export interface CatalogSimpleItem extends CatalogPrice {
  type: 'simple';
  /** Unidad vendible: la del carrito y las órdenes. */
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  categoryId: number;
  subcategoryId: number | null;
  /** Existencias informativas; `null` si el producto no lleva inventario. El servidor igual valida al vender. */
  stock: number | null;
  sku: string | null;
  barcode: string | null;
  /** `true` si al tocarlo se abre la configuración (reemplaza al antiguo tipo `configurable`). */
  hasModifiers: boolean;
  isDefaultExtra: boolean;
  pricingMode: CatalogPricingMode;
  /** Unidad de venta por peso (p. ej. "kg"); `null` si no es por peso. */
  saleUnit: string | null;
  saleUnitPrecision: number | null;
  /** Producto de precio libre: el cajero ingresa el importe. */
  openPrice: boolean;
  /** Solo con `include=modifiers` y una consulta de un único producto. */
  modifierGroups?: CatalogModifierGroup[];
  /** Solo con `include=modifiers`: etiquetas de las promociones vigentes sin restricción de opción (banner de Pedilo). */
  activePromoLabels?: string[];
}

/** Una variante (talle/color) de un estilo; es una unidad vendible. */
export interface CatalogVariant extends CatalogPrice {
  id: number;
  /** Nombre compuesto listo para mostrar ("Remera - Azul - M"). */
  displayName: string;
  sku: string | null;
  barcode: string | null;
  stock: number | null;
  colorName: string | null;
  sizeName: string | null;
}

/** Familia de variantes (retail). No es una unidad vendible: no tiene `id`, solo `templateId`. */
export interface CatalogStyleItem {
  type: 'style';
  templateId: number;
  name: string;
  imageUrl: string | null;
  categoryId: number;
  subcategoryId: number | null;
  /** "Desde": el menor `price` entre sus variantes. */
  price: number;
  /** Ya ordenadas por el servidor. */
  variants: CatalogVariant[];
}

export type CatalogItem = CatalogSimpleItem | CatalogStyleItem;

export interface CatalogSubcategory {
  id: number;
  name: string;
}

/** Categoría de venta; se entrega una sola vez (no se repite en cada item). */
export interface CatalogCategory {
  id: number;
  name: string;
  isDefault: boolean;
  sortOrder: number;
  isComboCategory: boolean;
  /** Rol del sistema (p. ej. `DRINKS`, `SIDES`); `null` si no tiene. */
  systemRole: string | null;
  subcategories: CatalogSubcategory[];
}

export interface CatalogComboItem {
  id: number;
  productId: number;
  name: string;
  imageUrl: string | null;
  quantity: number;
  isMain: boolean;
}

/** Hueco de elección de un combo (por categoría o subcategoría). */
export interface CatalogComboInclusion {
  id: number;
  name: string | null;
  categoryId: number | null;
  subcategoryId: number | null;
  minChoices: number;
  maxChoices: number;
  pricingMode: string;
  percentOff: number | null;
  amountOff: number | null;
  fixedPrice: number | null;
  priceCap: number | null;
  surchargeIfAboveCap: boolean;
}

export interface CatalogComboOptionOverride {
  modifierOptionId: number;
  isEnabled: boolean;
  extraOverride: number | null;
}

/**
 * Combo vendible en el canal pedido. Mismo triple de precio que un producto.
 * Provisorio en el detalle de `items`/`categoryInclusions`/`optionOverrides`: se afina en 2.10 y 3.7 con el uso real de `ComboSlotModal`.
 */
export interface CatalogCombo extends CatalogPrice {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  categoryId: number | null;
  subcategoryId: number | null;
  items: CatalogComboItem[];
  categoryInclusions: CatalogComboInclusion[];
  optionOverrides: CatalogComboOptionOverride[];
}

/** Un lugar del combo (una unidad de un producto fijo) con los modificadores que el cajero configura. */
export interface CatalogComboSlot {
  comboItemId: number;
  /** Número de unidad dentro del ítem (un ítem de cantidad 2 genera dos slots). */
  slotIndex: number;
  slotOrder: number;
  productId: number;
  productName: string;
  /** Con `includedFreeCount` ya resuelto por la regla del combo para este ítem. */
  modifierGroups: CatalogModifierGroup[];
}

/** Producto elegible dentro de un hueco de elección del combo (Pedilo lo muestra en la tienda). */
export interface CatalogComboChoice extends CatalogPrice {
  id: number;
  name: string;
  imageUrl: string | null;
  subcategoryId: number | null;
}

/** Detalle de un combo para armarlo (`GET /api/catalog/combos/:id?scope=pos`). */
export interface CatalogComboDetail extends CatalogCombo {
  slots: CatalogComboSlot[];
  /** Etiquetas de las promociones vigentes sin restricción de opción. */
  activePromoLabels: string[];
  /** Solo con `include=inclusionProducts`: productos elegibles por hueco (clave: id de la inclusión). */
  inclusionProducts?: Record<string, CatalogComboChoice[]>;
}

export interface CatalogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CatalogPage<T> {
  items: T[];
  pagination: CatalogPagination;
}

/** Envoltura de toda respuesta exitosa. */
export interface CatalogResponse<T> {
  success: true;
  data: T;
}
