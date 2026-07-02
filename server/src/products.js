import { config } from './config.js';

/**
 * Flattens a raw Algolia hit into the ProductSummary DTO from the API
 * contract (docs/api-contract.md). Price and stock are resolved against
 * the default store — the frontend never sees the per-store map.
 */
export function toProductSummary(hit) {
  const store = hit.stores?.[config.defaultStoreId];
  const price = store?.price
    ? {
        amount: store.price.amount,
        regularAmount: store.price.regularAmount,
        currency: store.price.currency,
        discountPercentage: store.discount?.percentage ?? 0,
      }
    : null;

  return {
    objectID: hit.objectID,
    name: hit.name,
    brand: hit.brand ?? null,
    category: hit.category ?? null,
    categoryId: hit.category_id ?? null,
    sku: hit.sku ?? null,
    imageUrl: hit.image_thumbnail_url ?? hit.images_list?.[0]?.url ?? null,
    price,
    inStock: (hit.in_stock_stores ?? []).includes(Number(config.defaultStoreId)),
  };
}

export function inStockFilter() {
  return `in_stock_stores:${config.defaultStoreId}`;
}

export function excludeObjectIDs(objectIDs) {
  return objectIDs.map((id) => `NOT objectID:${id}`).join(' AND ');
}

export function excludeCategories(categoryIds) {
  return categoryIds.filter(Boolean).map((id) => `NOT category_id:${id}`).join(' AND ');
}

export function combineFilters(...parts) {
  return parts.filter(Boolean).join(' AND ');
}
