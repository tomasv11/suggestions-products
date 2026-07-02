# Contexto del proyecto — POC Recomendaciones (Frequently Bought Together)

## Qué es esto

POC para la iniciativa **01 · Recomendaciones** de las Olimpiadas de IA de Jüsto (justo.mx).
Objetivo de negocio: mostrar sugerencias de productos relevantes en la página de producto (SKU) y en el carrito, para incrementar el ticket promedio y mejorar el descubrimiento de productos.

Decisión tomada: usar **Algolia Recommend — modelo Frequently Bought Together (FBT)** como motor, entrenado con el comportamiento histórico que ya existe en Algolia (Insights events). No se construye algoritmo propio en esta fase; el motor propio (co-ocurrencia con lift/PMI) queda como plan B / iteración futura si FBT no alcanza.

## Alcance de la POC (qué SÍ)

1. **Widget "También te puede interesar"** en la página de resultados/detalle de un producto (input: 1 objectID).
2. **Sección "Productos sugeridos"** en el carrito antes del checkout (input: N objectIDs, el modelo combina recomendaciones).
3. Entre **4 y 6 productos sugeridos** por sección (`maxRecommendations`, el default de Algolia es 3 — hay que subirlo explícitamente).
4. **Filtros de negocio** aplicados en el request (`queryParameters.filters`):
   - Solo productos con stock (`inStock:true` o el atributo real del índice — verificar).
   - Excluir productos que ya están en el carrito.
   - (Deseable) No sugerir misma subcategoría en el carrito: si ya hay leche, no ofrecer otra leche.
5. **Demo interna navegable**: buscador de SKU + widget FBT al lado, para mostrar la iniciativa.
6. **Validación con números**: coverage del modelo + mini backtest offline (ver "Criterios de éxito").

## Fuera de alcance (qué NO)

- Personalización profunda por usuario (es la iniciativa 02, no esta).
- A/B testing en producción (si escala, se usa la infra de dual-index existente — COM-409).
- Motor de recomendación propio.
- Integración real en el frontend productivo de Jüsto (la POC es standalone).

## Contexto técnico de Algolia

- Índice principal: **`mx-products`** (catálogo de productos de Jüsto MX).
- Ya existen eventos históricos de Insights en la app de Algolia (clicks y conversiones). **Antes de crear el modelo hay que auditar**:
  - Que existan eventos `conversion` (FBT entrena SOLO con conversiones).
  - Que el `userToken` sea consistente (customer ID logueado, no token anónimo rotativo — el modelo agrupa compras por usuario + día).
  - Distinguir `eventName` de compra completada vs. add-to-cart. **Entrenar solo con purchase** para no ensuciar el modelo.
- Modelo FBT: crear sobre `mx-products`, variante **relaxed** (default) para arrancar; comparar con **strict** si las recomendaciones inferidas resultan raras para grocery.
- El primer entrenamiento tarda horas; después re-entrena 1 vez por día (no configurable).
- Si los eventos existentes no sirven (mal userToken, solo add-to-cart, etc.), **plan B**: generar CSV desde el histórico de pedidos y subirlo por dashboard. Formato: columnas `userToken, timestamp, eventType, eventName, objectID` con header, ISO 8601 extendido, una fila por objectID, timestamps cubriendo ≥30 días, eventos >90 días se ignoran, objectIDs deben existir en el índice, máx 100 MB, sin BOM/U+FEFF.

## Stack sugerido para la POC

- **Frontend demo**: página web simple (Vite + React o HTML/JS plano — priorizar velocidad).
- Librerías: `algoliasearch` (búsqueda de SKUs para la demo), `@algolia/recommend` + `@algolia/recommend-js` o `@algolia/recommend-react` (widget FBT).
- **Scripts de validación**: Node o Python para el backtest offline y el chequeo de coverage.
- Credenciales por variables de entorno (`.env`, NUNCA commitear):
  - `ALGOLIA_APP_ID`
  - `ALGOLIA_SEARCH_ONLY_KEY` (para el frontend demo)
  - `ALGOLIA_ADMIN_KEY` (solo para scripts locales de validación, si hace falta)

## Estructura propuesta del repo

```
poc-fbt/
├── context.md              # este archivo
├── demo/                   # frontend de demo (buscador SKU + widgets FBT producto y carrito)
├── scripts/
│   ├── audit-events.*      # auditoría de eventos de Insights (tipos, userTokens, eventNames)
│   ├── backtest.*          # backtest offline contra pedidos históricos
│   └── build-csv.*         # plan B: generación del CSV de entrenamiento desde pedidos
└── docs/
    └── resultados.md       # coverage, backtest, screenshots, conclusiones para la presentación
```

## Plan de trabajo

1. **Auditoría de eventos** (bloqueante): script que consulte/analice los eventos de Insights y confirme que sirven para entrenar FBT. Output: informe corto en `docs/`.
2. **Crear y entrenar el modelo** (manual, dashboard de Algolia): FBT sobre `mx-products`, solo eventos de purchase, relaxed.
3. **Medir coverage**: % del catálogo con recomendaciones. Si es bajo, documentar y evaluar fallback (Related Items / Looking Similar) para el long tail.
4. **Eyeball test**: 10–15 SKUs conocidos (alta rotación tipo leche/coca, media rotación, long tail; incluir SKUs de Bebidas del reporte de pricing). Documentar en `docs/resultados.md`.
5. **Demo frontend**: buscador de SKU + widget "También te puede interesar" (1 objectID) + simulador de carrito con "Productos sugeridos" (N objectIDs) aplicando filtros de negocio.
6. **Backtest offline**: con pedidos históricos no usados en el eyeball test, medir hit-rate: de las top 4–6 sugerencias para un producto, ¿cuántas veces alguna estaba realmente en el mismo carrito?
7. **Cierre**: consolidar números + screenshots en `docs/resultados.md` como insumo de la presentación de la olimpiada.

## Criterios de éxito de la POC

- Modelo FBT entrenado con data real de Jüsto.
- Coverage del catálogo conocido y documentado.
- Backtest con hit-rate medido (baseline para comparar contra un eventual motor propio).
- Demo navegable funcionando con los dos placements (producto y carrito) y filtros de negocio aplicados.
- Recomendación fundada: ¿FBT alcanza como MVP o se justifica el motor propio con lift/PMI?

## Ideas para diferenciarse en la olimpiada (nice to have, no bloquean)

- **Explicabilidad** en el widget: "el X% de los que compraron esto también llevaron…".
- **Título dinámico con LLM** según contexto del carrito ("Para acompañar tu asado 🔥" si hay carne y carbón).
- Priorizar por **margen** a igualdad de score (habla directo al jurado de negocio).
- En carrito, sugerir ticket bajo-medio (compra impulsiva), no productos más caros que todo el carrito.
- Visión B2B: el mismo motor aplicado a reposición en el canal farma (Marzam).

## Convenciones

- Idioma del código y commits: inglés. Docs internas: español.
- Código simple y funcional > abstracciones prematuras. Es una POC: optimizar para demo y aprendizaje, no para producción.
- Ningún secreto en el repo. `.env.example` con placeholders.
- Cada script deja output legible (tablas/resumen) pensado para pegar en `docs/resultados.md`.