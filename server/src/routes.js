import { Router } from 'express';
import { getObject, searchIndex } from './algolia.js';
import { combineFilters, inStockFilter, toProductSummary } from './products.js';
import { cartRecommendations, productRecommendations } from './recommend.js';

export const router = Router();

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function clampedInt(raw, { fallback, min, max }) {
  if (raw === undefined) return fallback;
  const value = Number.parseInt(raw, 10);
  if (Number.isNaN(value)) throw new HttpError(400, 'BAD_REQUEST', `Invalid number: ${raw}`);
  return Math.min(Math.max(value, min), max);
}

router.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

router.get('/api/products/search', async (req, res, next) => {
  try {
    const query = typeof req.query.query === 'string' ? req.query.query : '';
    const limit = clampedInt(req.query.limit, { fallback: 10, min: 1, max: 50 });
    const filters = combineFilters(req.query.inStockOnly === 'true' ? inStockFilter() : '');
    const data = await searchIndex({ query, hitsPerPage: limit, filters });
    res.json({ query, nbHits: data.nbHits, hits: data.hits.map(toProductSummary) });
  } catch (err) {
    next(err);
  }
});

router.get('/api/products/:objectID', async (req, res, next) => {
  try {
    const hit = await getObject(req.params.objectID);
    if (!hit) throw new HttpError(404, 'NOT_FOUND', `Product ${req.params.objectID} not found`);
    res.json(toProductSummary(hit));
  } catch (err) {
    next(err);
  }
});

router.get('/api/recommendations/product/:objectID', async (req, res, next) => {
  try {
    const max = clampedInt(req.query.max, { fallback: 6, min: 1, max: 10 });
    const result = await productRecommendations({ objectID: req.params.objectID, max });
    if (!result) throw new HttpError(404, 'NOT_FOUND', `Product ${req.params.objectID} not found`);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/api/recommendations/cart', async (req, res, next) => {
  try {
    const { objectIDs } = req.body ?? {};
    if (!Array.isArray(objectIDs) || objectIDs.length === 0 || objectIDs.length > 30) {
      throw new HttpError(400, 'BAD_REQUEST', 'objectIDs must be an array of 1 to 30 strings');
    }
    if (!objectIDs.every((id) => typeof id === 'string' && id.length > 0)) {
      throw new HttpError(400, 'BAD_REQUEST', 'objectIDs must contain non-empty strings');
    }
    const max = clampedInt(req.body?.max, { fallback: 6, min: 1, max: 10 });
    res.json(await cartRecommendations({ objectIDs, max }));
  } catch (err) {
    next(err);
  }
});

// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  if (err.name === 'AlgoliaError') {
    return res.status(502).json({ error: { code: 'UPSTREAM_ERROR', message: err.message } });
  }
  console.error(err);
  return res.status(500).json({ error: { code: 'INTERNAL', message: 'Unexpected error' } });
}
