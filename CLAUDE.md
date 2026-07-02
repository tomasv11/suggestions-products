# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> Fuente de verdad del proyecto: **`context.md`** (leerlo antes de cualquier cambio de alcance). Este archivo lo resume y define el workflow operativo.

## Qué es este repo

POC **standalone** para la iniciativa *01 · Recomendaciones* de las Olimpiadas de IA de Jüsto: sugerencias de productos vía **Algolia Recommend — Frequently Bought Together (FBT)** sobre el índice **`mx-products`**. Dos placements: widget "También te puede interesar" (1 objectID, página de producto) y "Productos sugeridos" (N objectIDs, carrito). No es código productivo: optimizar para demo y aprendizaje, no para producción.

**Fuera de alcance**: personalización por usuario (iniciativa 02), A/B testing en producción, motor de recomendación propio (queda como plan B con lift/PMI), integración en el frontend productivo.

## Estado actual (2026-07-02)

```
docs/api-contract.md   # CONTRATO backend↔frontend — fuente de verdad de los shapes; cambios se acuerdan ahí primero
server/                # backend Express (Node 20, ESM, JS plano, sin SDK de Algolia — REST con fetch nativo)
demo/       (pendiente) # frontend demo: buscador SKU + widgets FBT (producto y carrito) — se desarrolla contra el contrato
scripts/    (pendiente) # audit-events.* · backtest.* · build-csv.*
docs/resultados.md (pendiente)
```

**Comandos** (desde `server/`): `npm install` · `npm start` · `npm run dev` (watch) · `PORT=3001 npm start` (override de puerto). Sin tests/lint todavía. Validación manual: curls de ejemplo al final de `docs/api-contract.md`.

**El modelo FBT está VIVO** (app productiva `35CEGSFO6X`, índice `mx-products`): eyeball test 15/15 + carrito con `source: "fbt"` y scores reales (2026-07-02). El fallback queda como red de seguridad. Deploy: `render.yaml` (Blueprint) + repo `github.com/tomasv11/suggestions-products`.

## Stack y credenciales

- **Demo**: Vite + React o HTML/JS plano — priorizar velocidad. Librerías: `algoliasearch`, `@algolia/recommend` + `@algolia/recommend-js` o `@algolia/recommend-react`.
- **Scripts de validación**: Node o Python.
- **`.env` local (gitignored, NUNCA commitear)** — variables reales ya definidas: `ALGOLIA_APP_ID`, `ALGOLIA_API_KEY`, `ALGOLIA_INDEX`, `DEFAULT_STORE_ID`, `PORT`. Mantener `.env.example` sincronizado con placeholders.
- MCP `algolia` disponible (read-only, hosted) para explorar índices/analytics sin escribir código.

## Convenciones (OVERRIDE del CLAUDE.md raíz)

- **Código y commits en inglés**; docs internas en español. (El estándar del monorepo — código en español, hexagonal, `@justomx/logger`, Zod — NO aplica aquí: es una POC standalone.)
- Código simple y funcional > abstracciones prematuras.
- Cada script deja output legible (tablas/resumen) listo para pegar en `docs/resultados.md`.
- Conventional Commits sí aplica (`feat:`, `fix:`, `docs:`...).

## Gotchas del entorno (verificados 2026-07-02)

- **Hay DOS apps de Algolia** y confundirlas cuesta horas: `35CEGSFO6X` = **productiva** (`mx-products`, search key pública, **modelo FBT bought-together entrenado y vivo**) — es la que usa el `.env` actual. `KXAGDHZCFO` = dev (índice `substitute-products`, copia del catálogo con productos `TST-STG-*` y precios rotos, key restringida a ese índice, SIN modelo FBT → Recommend da `404 "Index does not exist"`). Mismo esquema de registro en ambas.
- El contrato ↔ frontend usa `source: "fbt" | "fallback"`; el fallback (por categoría raíz sin la hoja) es red de seguridad para SKUs sin cobertura del modelo.
- Test cases (`test-cases.md`): 15 SKUs fijados por objectID desde demanda real de prod (Snowflake `ODS_MS_ORDERS.MAIN_ORDER` con `LATERAL FLATTEN(LINES)`; `LINES[].productSku` = product id = objectID de Algolia). Ojo: `ODS_ECOMMERCE_V.ORDER_ORDER*` está muerta (legacy, 0 órdenes nuevas).
- **Stock**: el atributo real es `in_stock_stores` (array de store IDs, facetable) → filtro `in_stock_stores:{DEFAULT_STORE_ID}`. NO existe `inStock:true`. Precio por tienda en `stores.{id}.price` (`amount`, `regularAmount`) + `discount.percentage`.
- `attributesForFaceting`: `brand`, `categories.id`, `category_id`, `collections.id`, `in_stock_stores`, `seasonal_test_v5`. `is_published` NO es filtrable (el índice dev tiene productos de prueba `TST-STG-*` que se cuelan en resultados).
- **El shell exporta `ALGOLIA_API_KEY`/`ALGOLIA_APP_ID` globales** (`.bashrc`, para tooling del monorepo) que apuntan a otra cosa. `server/src/config.js` prioriza el `.env` del repo sobre `process.env` por esto — no "simplificar" a `dotenv.config()` plano.
- El **puerto 3000 suele estar ocupado** por otro proceso local (que también responde `/health` — confunde la validación). Usar `PORT=3001` para pruebas.
- Recommend REST: `POST /1/indexes/*/recommendations`, requiere `threshold` (0); modelo no entrenado → `404 "Index does not exist"`.

## Gotchas de Algolia FBT (no reaprender)

- FBT entrena **solo con eventos `conversion`**; auditar antes de crear el modelo que existan, que el `userToken` sea consistente (customer ID logueado, no anónimo rotativo) y **entrenar solo con purchase**, no add-to-cart.
- `maxRecommendations` default es 3 → subirlo explícito a 4–6.
- Filtros de negocio van en el request (`queryParameters.filters`): solo stock (verificar el atributo real del índice), excluir productos ya en el carrito, (deseable) no repetir subcategoría en carrito.
- Modelo: variante **relaxed** para arrancar; comparar con strict si las inferencias resultan raras para grocery.
- Primer entrenamiento tarda horas; re-entrena 1×/día (no configurable).
- Plan B (eventos no sirven): CSV por dashboard — columnas `userToken, timestamp, eventType, eventName, objectID` con header, ISO 8601 extendido, una fila por objectID, ≥30 días de datos (>90 días se ignoran), objectIDs existentes en el índice, máx 100 MB, sin BOM.

## Workflow OIVF (Orquestación → Implementación → Validación → Feedback)

Toda tarea no trivial de este repo sigue este ciclo (versión ligera del OIVF del monorepo — al ser POC, no aplica el pipeline SDD completo salvo que el cambio lo amerite):

1. **Orquestación** — Antes de codear: releer la sección relevante de `context.md`, revisar Engram (`mem_search`, project `Justo`) y `.progress/` del monorepo, y descomponer la tarea contra el *Plan de trabajo* de `context.md` (auditoría de eventos es **bloqueante** antes del modelo). Delegar a sub-agentes (`Agent`) lo que sea investigación amplia o paralelizable; inline lo trivial.
2. **Implementación** — Escribir el código/script del paso, respetando las convenciones de arriba. Batches chicos y demostrables (un script, un widget), no big-bang.
3. **Validación** — Cada entrega se valida **con números u observación real**, no solo "compila": correr el script contra data real de Algolia, levantar la demo y ejercitar el flujo, medir coverage/hit-rate según los *Criterios de éxito*. Si hay lint/tests configurados, correrlos también.
4. **Feedback** — Volcar resultados legibles en `docs/resultados.md` (insumo directo de la presentación); si la validación falla, analizar la brecha y volver a (2) — máx 3 iteraciones antes de escalar al usuario. Al cerrar: guardar aprendizajes durables en Engram, actualizar `.progress/` si queda trabajo en vuelo, y actualizar este CLAUDE.md si cambió algo estructural (comandos, decisiones).

## Criterios de éxito de la POC (checklist de cierre)

- [ ] Modelo FBT entrenado con data real de Jüsto.
- [ ] Coverage del catálogo medido y documentado (si es bajo: evaluar fallback Related Items / Looking Similar para long tail).
- [ ] Backtest offline con hit-rate medido (baseline vs. eventual motor propio).
- [ ] Demo navegable con ambos placements y filtros de negocio aplicados.
- [ ] Recomendación fundada en `docs/resultados.md`: ¿FBT alcanza como MVP o se justifica motor propio?
