# Contrato de API — POC Recomendaciones FBT

> **Este documento es el contrato entre backend y frontend.** El frontend puede desarrollarse contra estos shapes sin esperar al backend ni al modelo FBT. Cualquier cambio al contrato se acuerda aquí primero.

- Base URL local: `http://localhost:3000` (configurable con `PORT`).
- Todas las respuestas son JSON, UTF-8. CORS habilitado (demo corre en otro puerto).
- Índice Algolia real: `substitute-products` (la API key solo permite ese índice). Tienda por defecto: `DEFAULT_STORE_ID=9`.

## Tipos

### `ProductSummary`

Producto normalizado (el backend aplana el shape crudo de Algolia — el frontend nunca ve `stores.{id}`):

```json
{
  "objectID": "22025",
  "name": "Leche Santa Clara Deslactosada 6x750ml",
  "brand": "Santa Clara",
  "category": "Leche",
  "categoryId": "820",
  "sku": "7501055367979",
  "imageUrl": "https://media-dragon.dev.justo.cloud/__sized__/products/Leche_Santa_Clara_Deslactosada_6x750ml-thumbnail-255x255-70.jpg",
  "price": {
    "amount": 132,
    "regularAmount": 145,
    "currency": "MXN",
    "discountPercentage": 9
  },
  "inStock": true
}
```

Notas:
- `price` puede ser `null` si el producto no tiene precio para la tienda por defecto.
- `discountPercentage` es `0` si no hay descuento.
- `inStock` se calcula con `in_stock_stores` vs. `DEFAULT_STORE_ID`.

### `Recommendation`

`ProductSummary` + score del modelo:

```json
{ "...ProductSummary": "...", "score": 0.83 }
```

- `score` es `null` cuando `source` es `"fallback"` (ver abajo).

### Error

Toda respuesta no-2xx tiene este shape:

```json
{ "error": { "code": "NOT_FOUND", "message": "Product 999 not found" } }
```

Códigos: `BAD_REQUEST` (400) · `NOT_FOUND` (404) · `UPSTREAM_ERROR` (502, Algolia falló) · `INTERNAL` (500).

## Endpoints

### `GET /health`

`200` → `{ "status": "ok" }`

### `GET /api/products/search`

Buscador de SKUs para la demo.

| Query param | Tipo | Default | Descripción |
|---|---|---|---|
| `query` | string | `""` | Texto de búsqueda (nombre, marca, categoría, SKU) |
| `limit` | number | `10` | Máx. resultados (1–50) |
| `inStockOnly` | boolean | `false` | Filtrar solo con stock en la tienda default |

`200`:

```json
{
  "query": "leche",
  "nbHits": 132,
  "hits": [ { "...ProductSummary": "..." } ]
}
```

### `GET /api/products/:objectID`

Detalle de un producto. `200` → `ProductSummary` · `404` si no existe.

### `GET /api/recommendations/product/:objectID`

Widget **"También te puede interesar"** (página de producto, 1 objectID).

| Query param | Tipo | Default | Descripción |
|---|---|---|---|
| `max` | number | `6` | Cantidad de sugerencias (1–10; la POC usa 4–6) |

`200`:

```json
{
  "source": "fbt",
  "anchor": { "...ProductSummary": "...(el producto consultado)" },
  "items": [ { "...Recommendation": "..." } ]
}
```

- `source: "fbt"` → vienen del modelo Frequently Bought Together (con `score`).
- `source: "fallback"` → **el modelo FBT aún no está entrenado** (o no cubre ese SKU): el backend devuelve productos con stock de la **misma categoría raíz pero distinta subcategoría hoja** (complementos plausibles, nunca sustitutos: leche jamás sugiere otra leche; plátano sí puede sugerir palta), `score: null`. El shape es idéntico — el frontend no necesita ramificar, solo puede (opcional) mostrar un badge de "provisional".
- Filtros de negocio ya aplicados por el backend: solo stock en tienda default y nunca incluye el producto ancla.
- `404` si el `objectID` ancla no existe.

### `POST /api/recommendations/cart`

Sección **"Productos sugeridos"** en el carrito (N objectIDs).

Request body:

```json
{
  "objectIDs": ["22025", "10339"],
  "max": 6
}
```

- `objectIDs`: requerido, 1–30 items.
- `max`: opcional, default `6` (1–10).

`200`:

```json
{
  "source": "fbt",
  "items": [ { "...Recommendation": "..." } ]
}
```

Filtros de negocio aplicados por el backend:
1. Solo productos con stock en la tienda default (`in_stock_stores`).
2. Nunca sugiere productos que ya están en el carrito.
3. No sugiere productos de las mismas categorías (`category_id`) que ya hay en el carrito (si ya hay leche, no ofrece otra leche).

`400` si `objectIDs` falta, está vacío o no es array de strings.

## Semántica de `source` (importante para frontend)

El modelo FBT está **vivo** en la app productiva de Algolia (`mx-products`): los responses normales traen `source: "fbt"` con `score`. El `"fallback"` queda como red de seguridad para SKUs sin cobertura del modelo (devuelve complementos por categoría con `score: null`, mismo shape). El frontend debe tratar ambos igual visualmente (el badge es opcional para la demo de explicabilidad).

## Ejemplos rápidos (curl)

```bash
curl 'http://localhost:3000/api/products/search?query=leche&limit=5&inStockOnly=true'
curl 'http://localhost:3000/api/products/22025'
curl 'http://localhost:3000/api/recommendations/product/22025?max=6'
curl -X POST 'http://localhost:3000/api/recommendations/cart' \
  -H 'Content-Type: application/json' \
  -d '{"objectIDs":["22025"],"max":6}'
```
