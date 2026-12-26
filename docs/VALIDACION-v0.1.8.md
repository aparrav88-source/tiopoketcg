# Validación v0.1.8 Alpha — 25 de diciembre de 2026 (Chile)

## Hallazgos
- Las capturas comparaban distintas ediciones, no distintas variantes.
- Ficha original Base Set (1999): https://tcgmatch.cl/producto/catalogo/57617 — SKU 42382, BS 004/102.
- Ficha reedición Celebrations: Classic Collection (2021): https://tcgmatch.cl/producto/catalogo/35899 — SKU 250320, CCC 4/102.
- TCGdex: https://api.tcgdex.net/v2/en/cards/base1-4 y https://api.tcgdex.net/v2/es/cards/base1-4; https://api.tcgdex.net/v2/en/cards/cel25cc-CC002. La reedición tiene un identificador interno CC002 y la colección cuenta 25 cartas, pese a que su número impreso es 4/102. El catálogo español no ofrece ficha de la reedición, lo que no implica ausencia de ofertas en español.
- Se valida la identidad de 25 cartas Classic Collection comparando https://api.tcgdex.net/v2/en/sets/cel25cc y sus fichas individuales, https://tcgmatch.cl/cartas/pokemon/celebrations-classic-collection (24 productos), https://tcgmatch.cl/producto/catalogo/35914 (Garchomp) y https://tcgcsv.com/tcgplayer/3/2931/products (grupo 2931 y números/SKU de las 25 cartas).
- Se corrigen dos identificadores TCGdex erróneos: CC020 y CC021 referían respectivamente a los SKU 250301 y 250308 de Celebrations estándar, pero corresponden a los productos 250337 (Reshiram 113/114) y 250338 (Zekrom 114/114) de Classic Collection según TCGmatch y TCGCSV. Se utiliza un índice explícito verificado y nunca se transportan datos de los SKU incorrectos.
- El número físico se muestra y busca por separado del número interno, y se conservan las opciones de edición. El aviso en la ficha original permite acceder a la reedición con el sello de aniversario. OCR no reconoce con certeza automáticamente ese sello.

## Precios de referencia consultados
Registro extraído de la ficha pública por idioma, usando exclusivamente el campo de mercado publicado; no son estimaciones ni entradas manuales. Fuente de captura 25-12-2026 hora Chile.

| Edición | Idioma | Mínimo CLP | Mercado CLP | Máximo CLP |
|---|---|---:|---:|---:|
| CCC 4/102 | Español | 89500 | 100000 | 132526 |
| CCC 4/102 | Inglés | 70000 | 133000 | 239990 |
| BS 4/102 | Español | 299990 | 299995 | 300000 |
| BS 4/102 | Inglés | 250000 | 263150 | 276300 |

- Japonés sin valor verificable en estas dos fichas: guion.
- Base Set: Holofoil ilimitada, primera edición, sin sombra, copyright 1999-2000 son opciones diferenciadas. Se consolida la misma variante en inglés y español. La referencia de mercado de la ficha BS 42382 se muestra como referencia general de carta asociada al producto ilimitado, no como certificado de precio exacto del acabado; no se usa en las otras tres variantes.
- Se mantiene el respaldo TCGplayer solo para idiomas verificados.
- Imagen exacta de la reedición comprobada: https://tcgplayer-cdn.tcgplayer.com/product/250320_400w.jpg (JPEG 400x557, sello del aniversario y número 4/102).

## Alcance
- 25 identidades verificadas no equivalen a 25 fichas de precios sincronizadas. Se incorporan dos nuevas capturas reales y 25 candidatos al descubrimiento. Se amplían las fichas prioritarias a siete, con máximo de ocho adicionales por ejecución. Si la fuente omite datos necesarios para validar identidad (p.ej. artista), no se fabrican referencias; los guiones se mantienen. La sincronización gratuita sigue siendo gradual, no en tiempo real y sin API oficial TCGmatch.
- No se cambia workflow, servicio de conversión, carrito, cámara u OCR. El ZIP es acumulativo desde v0.1.6 e incluye la referencia Pikachu v0.1.7.
- Ajustes de responsividad en la ficha: etiquetas largas, columnas CLP y botón de reedición dentro del ancho móvil.

## Pruebas
- npm test: 29/29.
- npm run build: TypeScript, Vite, PWA superados.
- tests/charizard-browser.mjs: Chromium headless, anchos 320 y 390 px, dos resultados distintos para 4/102, filtro CCC 4/102, precios aislados, 4 variantes originales sin duplicados, navegación a reedición, imagen CDN por SKU y ausencia de overflow y errores JS.
- tests/celebrations-browser.mjs y tests/japanese-browser.mjs: regresiones superadas; verifican Pikachu, Mewtwo, Alakazam, variantes japonesas, valores CLP, carrito, CSV, fallback de imágenes y fuentes. Las pruebas de navegador usan respuestas de catálogo recopiladas y simulan red de imágenes/tipo de cambio; las referencias TCGmatch son capturas reales verificadas. La cámara física no se revalidó en esta revisión.
- No se ha publicado en el GitHub remoto; subir la actualización y ejecutar/esperar el workflow existente.
