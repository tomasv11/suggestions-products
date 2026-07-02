import { config } from './config.js';

const HOST = `https://${config.algolia.appId}-dsn.algolia.net`;

class AlgoliaError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'AlgoliaError';
    this.status = status;
  }
}

async function request(method, apiPath, body) {
  const res = await fetch(`${HOST}${apiPath}`, {
    method,
    headers: {
      'X-Algolia-Application-Id': config.algolia.appId,
      'X-Algolia-API-Key': config.algolia.apiKey,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new AlgoliaError(res.status, data.message || 'Algolia request failed');
  return data;
}

export async function searchIndex({ query = '', hitsPerPage = 10, filters = '' }) {
  return request('POST', `/1/indexes/${config.algolia.index}/query`, {
    query,
    hitsPerPage,
    ...(filters ? { filters } : {}),
  });
}

export async function getObject(objectID) {
  try {
    return await request('GET', `/1/indexes/${config.algolia.index}/${encodeURIComponent(objectID)}`);
  } catch (err) {
    if (err instanceof AlgoliaError && err.status === 404) return null;
    throw err;
  }
}

/**
 * Frequently Bought Together recommendations.
 * Returns null when the FBT model is not trained yet (Algolia answers 404
 * "Index does not exist") or does not cover the anchor objectID — callers
 * are expected to fall back to a search-based suggestion.
 */
export async function getBoughtTogether({ objectID, maxRecommendations, filters }) {
  try {
    const data = await request('POST', '/1/indexes/*/recommendations', {
      requests: [
        {
          indexName: config.algolia.index,
          model: 'bought-together',
          objectID,
          threshold: 0,
          maxRecommendations,
          ...(filters ? { queryParameters: { filters } } : {}),
        },
      ],
    });
    return data.results?.[0]?.hits ?? [];
  } catch (err) {
    if (err instanceof AlgoliaError && err.status === 404) return null;
    throw err;
  }
}

export { AlgoliaError };
