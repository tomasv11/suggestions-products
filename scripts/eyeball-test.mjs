// Eyeball test: reads product names from test-cases.md, resolves each one
// through the backend search, then requests recommendations per product and
// for the whole set as a simulated cart. Output is meant to be pasted into
// docs/resultados.md.
//
// Usage: node scripts/eyeball-test.mjs [--base http://localhost:3001] [--max 6]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : fallback;
}

const BASE = arg('base', process.env.BASE_URL || 'http://localhost:3001');
const MAX = Number(arg('max', 6));
const CASES_FILE = path.join(repoRoot, 'test-cases.md');

async function api(apiPath, options) {
  const res = await fetch(`${BASE}${apiPath}`, options);
  const data = await res.json();
  if (!res.ok) throw new Error(`${apiPath} -> ${res.status} ${data.error?.message ?? ''}`);
  return data;
}

const money = (price) =>
  price ? `$${price.amount}${price.discountPercentage ? ` (-${price.discountPercentage}%)` : ''}` : 's/precio';

function printItems(items) {
  if (items.length === 0) return console.log('  (sin resultados)');
  for (const item of items) {
    const score = item.score === null || item.score === undefined ? '—' : item.score.toFixed(3);
    console.log(
      `  ${item.objectID.padEnd(7)} ${item.name.slice(0, 52).padEnd(53)} ${String(item.category ?? '?').padEnd(20)} ${money(item.price).padEnd(14)} score: ${score}`
    );
  }
}

// Case lines are either "objectID | name" (pinned, preferred: search ranking
// can resolve ambiguous names to the wrong variant) or a plain product name.
const cases = fs
  .readFileSync(CASES_FILE, 'utf8')
  .split('\n')
  .map((line) => line.replace(/^[-*]\s*/, '').trim())
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const match = line.match(/^(\S+)\s*\|\s*(.+)$/);
    return match ? { objectID: match[1], name: match[2].trim() } : { name: line };
  });

console.log(`Eyeball test — ${cases.length} casos de ${path.basename(CASES_FILE)} · backend: ${BASE} · max: ${MAX}\n`);

const anchors = [];
for (const { objectID, name } of cases) {
  let hit;
  if (objectID) {
    hit = await api(`/api/products/${objectID}`).catch(() => null);
  } else {
    const search = await api(`/api/products/search?query=${encodeURIComponent(name)}&limit=1`);
    hit = search.hits[0];
  }
  if (!hit) {
    console.log(`## ${name}\n  ⚠️ ${objectID ? `objectID ${objectID} no existe en el índice` : 'sin resultados en el índice'}\n`);
    continue;
  }
  anchors.push(hit);

  const reco = await api(`/api/recommendations/product/${hit.objectID}?max=${MAX}`);
  console.log(`## ${name}`);
  console.log(
    `  ancla: ${hit.objectID} · ${hit.name} · ${hit.category ?? '?'} · ${money(hit.price)} · stock: ${hit.inStock ? 'sí' : 'NO'}`
  );
  console.log(`  source: ${reco.source}`);
  printItems(reco.items);
  console.log();
}

if (anchors.length > 1) {
  const objectIDs = anchors.map((anchor) => anchor.objectID);
  const cart = await api('/api/recommendations/cart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ objectIDs, max: MAX }),
  });
  console.log(`## Carrito simulado (${objectIDs.join(', ')})`);
  console.log(`  source: ${cart.source}`);
  printItems(cart.items);
}
