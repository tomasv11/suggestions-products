import { getBoughtTogether, getObject, searchIndex } from './algolia.js';
import {
  combineFilters,
  excludeCategories,
  excludeObjectIDs,
  inStockFilter,
  toProductSummary,
} from './products.js';

function toRecommendation(hit) {
  return { ...toProductSummary(hit), score: hit._score ?? null };
}

/**
 * Search-based fallback used while the FBT model is not trained (or does
 * not cover a SKU). Responses carry source: "fallback" and score: null so
 * the switch to the real model is transparent for the frontend.
 */
async function fallbackSearch({ max, filters }) {
  const data = await searchIndex({ query: '', hitsPerPage: max, filters });
  return data.hits.map((hit) => ({ ...toRecommendation(hit), score: null }));
}

/** "También te puede interesar" — product page widget (1 anchor objectID). */
export async function productRecommendations({ objectID, max }) {
  const anchorHit = await getObject(objectID);
  if (!anchorHit) return null;
  const anchor = toProductSummary(anchorHit);

  const filters = combineFilters(inStockFilter(), excludeObjectIDs([objectID]));
  const fbtHits = await getBoughtTogether({ objectID, maxRecommendations: max, filters });
  if (fbtHits && fbtHits.length > 0) {
    return { source: 'fbt', anchor, items: fbtHits.map(toRecommendation) };
  }

  // Fallback: complements, never substitutes — same ROOT category as the
  // anchor but excluding its leaf subcategory (banana -> avocado ok, milk ->
  // another milk never). categories_list is [root, ..., leaf]; being numeric
  // it filters without faceting.
  const rootCategoryId = anchorHit.categories_list?.[0];
  const fallbackFilters = combineFilters(
    inStockFilter(),
    excludeObjectIDs([objectID]),
    rootCategoryId !== undefined ? `categories_list = ${rootCategoryId}` : '',
    excludeCategories([anchor.categoryId])
  );
  const items = await fallbackSearch({ max, filters: fallbackFilters });
  return { source: 'fallback', anchor, items };
}

/** "Productos sugeridos" — cart section (N objectIDs, combined model). */
export async function cartRecommendations({ objectIDs, max }) {
  const cartHits = (await Promise.all(objectIDs.map(getObject))).filter(Boolean);
  const cartCategoryIds = [...new Set(cartHits.map((hit) => hit.category_id).filter(Boolean))];

  // Business filters: in stock, never suggest what is already in the cart,
  // and avoid repeating cart categories (milk in cart -> no more milk)
  const filters = combineFilters(
    inStockFilter(),
    excludeObjectIDs(objectIDs),
    excludeCategories(cartCategoryIds)
  );

  // The FBT REST model takes one objectID per request; fan out and merge
  // by best score, as recommended for multi-item carts
  const perItem = await Promise.all(
    objectIDs.map((objectID) => getBoughtTogether({ objectID, maxRecommendations: max, filters }))
  );

  if (perItem.every((hits) => hits === null)) {
    // Model not trained yet: fallback to in-stock products outside cart categories
    const items = await fallbackSearch({ max, filters });
    return { source: 'fallback', items };
  }

  const merged = new Map();
  for (const hit of perItem.filter(Boolean).flat()) {
    const previous = merged.get(hit.objectID);
    if (!previous || (hit._score ?? 0) > (previous._score ?? 0)) merged.set(hit.objectID, hit);
  }
  const items = [...merged.values()]
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0))
    .slice(0, max)
    .map(toRecommendation);

  if (items.length === 0) {
    const fallbackItems = await fallbackSearch({ max, filters });
    return { source: 'fallback', items: fallbackItems };
  }
  return { source: 'fbt', items };
}
