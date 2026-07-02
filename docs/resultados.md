# Resultados — POC Recomendaciones FBT

Documento acumulativo: coverage, eyeball tests, backtest y conclusiones para la presentación.

## Corrida 2026-07-02 — Baseline con fallback (modelo FBT aún NO entrenado)

Cómo reproducir: `node scripts/eyeball-test.mjs` (backend en `:3001`, casos en `test-cases.md`).
Todas las respuestas vinieron con `source: "fallback"` (productos de la misma categoría con stock) porque el modelo FBT todavía no existe. Esta corrida sirve como **baseline de comparación** para cuando se entrene el modelo: se re-corre el mismo script y se contrasta.

### Resumen por caso

| Caso | Ancla resuelta | Stock (tienda 9) | Sugerencias (fallback) |
|---|---|---|---|
| Tortillas de Maíz paquete 450g | 14156 · $16.9 | ❌ | 6 de categoría "Maíz" (más tortillas/tostadas) |
| Pepino Selecto | 10706 · $42.9 | ✅ | 6 de "Aguacate, Jitomate y Básicos" (verduras) |
| Plátano Chiapas Selecto | ⚠️ 25107 "…Cero Desperdicio" (sin precio, sin stock, sin categoría) | ❌ | 6 de "Plátano, Papaya y Tropicales" |
| Taquitos Congelados Alamesa Pollo 720g | 20569 · $110 | ✅ | 6 de "Platillos Principales" (platillos Jüsto) |
| **Carrito (los 4 juntos)** | — | — | Excluyó correctamente las 4 categorías del carrito; sugirió pollo, agua mineral… y 3 productos de prueba `TST-STG-*` |

### Observaciones

1. **El fallback sugiere sustitutos, no complementos** (tortillas → más tortillas). Es la limitación esperada del fallback por categoría; el valor del modelo FBT es exactamente ese: complementos por co-ocurrencia de compra. Este contraste es un buen argumento para la presentación.
2. **Los filtros de negocio funcionan**: todas las sugerencias tienen stock en la tienda default, y el carrito no repitió ninguna categoría de los productos del carrito.
3. **Ruido del índice dev** (`substitute-products`): productos de prueba `TST-STG-*` aparecen en el carrito (no filtrables: `is_published` no está en `attributesForFaceting`); precios raros ($0.02 el Plátano Chiapas 10629); el hit 25107 no tiene precio/categoría/stock. Para la demo final conviene curar los casos o pedir que agreguen `is_published` como facet.
4. **La búsqueda resolvió mal 1 de 4 casos**: "Plátano Chiapas Selecto" → matcheó primero la variante "Cero Desperdicio" (25107) en vez de 10629. Con `limit=1` el eyeball es sensible al ranking; para casos ambiguos conviene fijar objectIDs en `test-cases.md`.
5. 2 de 4 anclas sin stock en tienda 9 — el widget de producto igualmente responde (correcto: la página de producto existe aunque no haya stock).

## Corrida 2 — 2026-07-02 · 15 casos de producción + fallback sin sustitutos

**Test cases regenerados desde producción** (Snowflake read-only, `MX_JUSTO_PROD.ODS_MS_ORDERS.MAIN_ORDER`, brand JUSTO, DELIVERED, últimos 30 días): 5,027 productos con demanda → 6 alta rotación (top: Plátano 7,094 órdenes, Aguacate 5,975, Jitomate 5,576) + 5 media (~25 órdenes: Coca-Cola 6pack, Rexona, Atún Tuny…) + 4 long tail (3 órdenes: Vino Trivento, Café Oro, Always, Salsa La Anita). Fijados por `objectID` en `test-cases.md`; máx 2 por categoría; verificados contra el índice (resolución índice dev: alta 39/40, media 22/40, long tail 21/40 — el índice dev no tiene todo el catálogo prod).

**Fallback corregido — complementos, nunca sustitutos**: misma categoría **raíz** (`categories_list[0]`, filtro numérico sin faceting) excluyendo la subcategoría **hoja** (`category_id`). Resultado verificado en los 15 casos: leche jamás sugiere leche, Coca-Cola sugiere aguas minerales (no otras colas), Rexona sugiere gel/jabón/talco (no otros desodorantes), plátano puede sugerir palta. El carrito ya excluía las hojas del carrito (sin cambio).

### Observaciones corrida 2

1. **Fallback repetitivo dentro de una misma raíz**: con query vacía, todas las frutas/verduras reciben las mismas 6 sugerencias (ranking estático del índice). Cosmético para la demo; el FBT real lo resuelve. Mitigación barata si molesta: variar página/aleatorizar.
2. Persiste el ruido dev: `TST-STG-*` en carrito, precios raros ($0.02 plátano, $1,173 vino).
3. El índice dev **no cubre ~45% de los productos de media/long tail de prod** — el coverage real del modelo hay que medirlo contra el índice donde se entrene.

## Corrida 3 — 2026-07-02 · 🎉 MODELO FBT REAL (app productiva)

**Descubrimiento clave**: el modelo bought-together **ya estaba entrenado** — pero en la app productiva de Algolia (`35CEGSFO6X`, índice `mx-products`), no en la app dev (`KXAGDHZCFO`/`substitute-products`) a la que apuntaba el `.env`. Migrado el backend a la app productiva: **15/15 casos + carrito respondieron `source: "fbt"` con scores reales, cero fallback**.

### Calidad por bucket (eyeball)

- **Alta rotación — excelente**: Plátano → Aguacate (100) / Jitomate (98.9) / Zanahoria (94.2); Limón → Jitomate/Pepino/Plátano; Cebolla → Jitomate/Zanahoria/Calabaza. Complementos de canasta básica, intuitivos y simétricos.
- **Media — buena**: Coca Original → Coca Zero (100) + otros formatos Coca; Atún Tuny → otras variantes Tuny. Nota: el modelo sí devuelve misma subcategoría hoja cuando la co-compra es real (formatos/variantes) — el "no sustitutos" solo aplica al fallback; discutir si el negocio quiere ese filtro también sobre FBT.
- **Long tail — ruidosa (esperado con variante relaxed)**: Vino Blanco Trivento → Rodillo Quita Pelusas (100); Café Descafeinado → Cerveza; Always → Cereal All-Bran. Con ~3 órdenes/30d la co-ocurrencia es anecdótica. Insumo directo para la comparación **relaxed vs strict** del plan.
- **Coverage por ítem**: el modelo devuelve 2–3 recomendaciones por ancla (pedimos 6) — medir coverage global del catálogo es el siguiente número.
- **Carrito (15 ítems)**: merge por mejor score entre anclas, respeta exclusión de ítems y categorías del carrito (Coca Zero entró porque es hoja distinta a Coca Original ✓).

### Pendiente

- [ ] Medir **coverage** global del modelo sobre `mx-products`.
- [ ] Backtest offline con pedidos históricos (hit-rate top 4–6) — la base de Snowflake ya está dominada.
- [ ] Evaluar variante **strict** para el long tail ruidoso.
- [ ] Decidir si el filtro "no misma subcategoría" debe aplicarse también sobre resultados FBT (hoy solo el carrito lo hace).
