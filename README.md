# suggestions-products

POC de recomendaciones de productos (**Frequently Bought Together** con Algolia Recommend) para la iniciativa *01 · Recomendaciones* de las Olimpiadas de IA de Jüsto.

Dos placements: widget **"También te puede interesar"** en la página de producto y **"Productos sugeridos"** en el carrito, con filtros de negocio (solo stock, sin repetir lo que ya está en el carrito ni su subcategoría). El modelo FBT está vivo sobre `mx-products`; para SKUs sin cobertura el backend responde con un fallback por categoría (misma raíz, distinta subcategoría — complementos, nunca sustitutos) usando el mismo contrato (`source: "fbt" | "fallback"`).

- Contexto completo y alcance: [`context.md`](context.md)
- **Contrato de API** (backend ↔ frontend): [`docs/api-contract.md`](docs/api-contract.md)
- Resultados (eyeball tests, coverage, backtest): [`docs/resultados.md`](docs/resultados.md)

## Estructura

```
server/     Backend Express (Node 20, ESM) — proxy a Algolia search + Recommend con fallback
scripts/    eyeball-test.mjs — corre los casos de test-cases.md contra el backend
docs/       Contrato de API y resultados
demo/       (pendiente) Frontend de demo
```

## Correr local

```bash
cp .env.example .env   # completar credenciales de Algolia
cd server
npm install
npm start              # http://localhost:3000 (o PORT=3001 npm start)
```

Smoke test: `curl localhost:3000/health` · más ejemplos al final de [`docs/api-contract.md`](docs/api-contract.md).

Eyeball test (backend corriendo): `node scripts/eyeball-test.mjs --base http://localhost:3000`

## Deploy en Render

El repo incluye [`render.yaml`](render.yaml) (Blueprint). En Render: **New → Blueprint**, apuntar a este repo y setear las env vars secretas (`ALGOLIA_APP_ID`, `ALGOLIA_API_KEY`) en el dashboard — `ALGOLIA_INDEX` y `DEFAULT_STORE_ID` ya vienen en el blueprint. Health check: `/health`. Render inyecta `PORT` automáticamente.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `ALGOLIA_APP_ID` | App de Algolia |
| `ALGOLIA_API_KEY` | API key (restringida al índice `substitute-products`) |
| `ALGOLIA_INDEX` | Índice de productos (default `substitute-products`) |
| `DEFAULT_STORE_ID` | Tienda para precio/stock (default `9`) |
| `PORT` | Puerto HTTP (default `3000`; Render lo inyecta) |
