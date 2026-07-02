# Casos de prueba — eyeball test
# Fuente: demanda real de producción (Snowflake MX_JUSTO_PROD.ODS_MS_ORDERS.MAIN_ORDER,
# brand JUSTO, órdenes DELIVERED, últimos 30 días al 2026-07-02; 5,027 productos con demanda).
# Formato: objectID | nombre (fijado por ID — el ranking de búsqueda puede resolver mal nombres ambiguos).
# Buckets: 6 alta rotación (top 40) · 5 media (~p45) · 4 long tail (~p90). Máx 2 por categoría.

# — Alta rotación —
10629 | Plátano Chiapas Selecto
10670 | Aguacate Hass
10698 | Jitomate Saladette Selecto
10679 | Cebolla Blanca Selecta
10711 | Zanahoria Selecta
10661 | Limón sin Semilla en malla 480g

# — Media rotación —
11718 | Refresco Coca Cola Original 6x355ml
20892 | Antitranspirante Rexona Antibacterial + Invisible 6x45g
12020 | Atún Tuny Hierbas Finas 75g
21744 | Jabón de Tocador Dove Pepino y Té Verde 4x90g
16695 | Aceitunas Serpis Manzanilla sin Hueso 740g

# — Long tail —
21853 | Vino Blanco Trivento White Malbec 750ml
14947 | Café Soluble Oro Descafeinado 175g
11531 | Protectores Diarios Always Largos 16 pzs
21965 | Salsa La Anita Chile Habanero Tatemado Roja 150g
