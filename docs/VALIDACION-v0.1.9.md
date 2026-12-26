# Validación v0.1.9 Alpha — 25 de diciembre de 2026 (Chile)

## Fuentes comprobadas

- TCGCSV: https://tcgcsv.com/ y https://tcgcsv.com/last-updated.txt. Exportación publicada 2026-12-25T20:05:55.000Z. Categoría 3: 222/222 grupos, 27.838 referencias positivas con número de carta; 32 particiones. Sin duplicados de producto en el resultado consolidado. Los datos corresponden a referencias TCGplayer agregadas, no desglose por idioma.
- Categoría 85 Pokémon Japan: 123 grupos con correspondencia única de código de conjunto en TCGdex. Se obtuvieron registros válidos para 120; L3, EBB y SM7A no tenían números suficientemente verificables. 12.624 números de cartas correspondientes, 11.698 con al menos una referencia de mercado positiva y 13.744 precios de variante positivos.
- TCGdex https://api.tcgdex.net/v2/en/cards y /ja/cards: línea base de 23.919 IDs en inglés y 13.361 japoneses. La primera sección de novedades tiene cinco cartas de Delta Reign, lanzamiento 2026-11-06, no fechas individuales de alta. Actualización mediante diferencia diaria de IDs.
- TCGmatch https://developers.tcgmatch.cl/: la API gratuita tiene cuota mensual de 1.000 créditos; la respuesta de precio de carta con datos consume 3 créditos; el desglose por idioma no está disponible en ese plan. La sincronización de las fichas públicas sigue siendo limitada, independiente de las referencias globales. No se declara haber implementado la API oficial.
- Frankfurter, https://api.frankfurter.dev/v2/rate/USD/CLP: conversión al peso chileno con fecha de vigencia; si falla, se conserva el último valor verificado con su fecha.

## Validaciones técnicas

- Todos los 27.838 registros del catálogo inicial se verificaron por esquema, producto, valor y partición.
- Snorlax ex 076/131 Prismatic Evolutions, SKU 610431: TCGCSV mercado USD 1,16, mínimo 0,50, máximo 22,23; TCGdex captura anterior USD 1,20. Se escoge el dato de mercado válido más reciente. El precio no se atribuye a inglés, español ni japonés. Con tasa de respaldo del 25-12-2026, aproximadamente CLP 1.177. Sello de edición y Jumbo sin valores verificables; no se copian los de Holofoil.
- Heracross de Delta Reign, Exeggcute de Prismatic Evolutions y Scyther de Temporal Forces: consultas independientes de las semillas de TCGmatch, usando referencias del catálogo completo. Se rechazan números, ediciones, productos o acabados incompatibles.
- Pruebas de navegador con capturas verificadas de TCGdex, datos estáticos reales, FX de respaldo e imágenes de red simuladas: vista móvil, cinco novedades, búsqueda numérica, referencias CLP, ausencia de filas sin confirmar y de compra con precio general, enlaces, variantes, sin desbordamiento a 320/390 px.
- No se comprueba la disponibilidad de cada precio en tiempo real, ni todas las combinaciones de edición/idioma, ni las imágenes de cada carta. Los archivos de mercado de TCGCSV se validan en conjunto; su correspondencia concreta depende de la identidad publicada por TCGdex. La fuente no ofrece precios para todas las cartas existentes.
