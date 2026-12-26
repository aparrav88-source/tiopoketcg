# Validación v0.1.7 Alpha — 25-12-2026 (Chile)

## Hallazgo y corrección
- Ficha consultada directamente: https://tcgmatch.cl/producto/catalogo/35852.
- Identidad cotejada con https://api.tcgdex.net/v2/en/cards/cel25-5 y https://api.tcgdex.net/v2/es/cards/cel25-5: Pikachu Celebrations 005/025, Mitsuhiro Arita, producto TCGplayer 250303 y único acabado Holofoil.
- El archivo de precios `https://aparrav88-source.github.io/tiopoketcg/data/match/250303.json` devolvió 404 antes de la corrección. El catálogo original sí contiene los precios públicos por idioma.
- Se incorpora el registro `public/data/match/250303.json`, extraído con el validador de identidad existente, no transcrito desde la captura ni estimado. El campo de mercado es `markets.tcgmatch.byLanguage.<idioma>.prices.market`, sin usar `mid` como sustituto. La fecha de captura UTC 26-12-2026 corresponde a la noche del 25 de diciembre en Chile.
- Español: 5.000 / 7.625 / 10.000 CLP. Inglés: 4.500 / 6.250 / 15.000 CLP. Japonés: 12.000 / 13.500 / 15.000 CLP. La fila japonesa corresponde a una referencia publicada por idioma en esa ficha; no certifica una impresión japonesa concreta ni un acabado distinto.
- TCGplayer de esta ficha occidental informa precios agregados en USD sin idioma comprobado; no se atribuyen arbitrariamente a inglés o español.
- Se distingue la ausencia de referencia TCGmatch sincronizada del precio de una variante o idioma no verificable. Los guiones no significan valor cero.
- La variante única se muestra como texto, sin botón; el selector sigue disponible cuando hay varias. Se conserva el caso de acabado sin confirmar. También se añade el alias CEL para búsquedas por edición.

## Cobertura y actualización
- Pikachu se añade a las cinco fichas prioritarias, con la misma ejecución diaria sin servidor.
- La lista de descubrimiento añade 24 productos de la página pública https://tcgmatch.cl/cartas/pokemon/celebrations (la lista pasa de 48 a 72 candidatos). No se asignan precios por el mero descubrimiento de la carta. Se mantienen ocho consultas adicionales por ejecución, límites de frecuencia, validación de identidad, robots.txt y conservación de la última referencia.
- La sincronización no es una API oficial de TCGmatch, no garantiza precios en tiempo real ni cobertura completa. Si TCGmatch cambia o restringe el acceso se mantiene la última referencia válida. La ampliación general del catálogo requiere tiempo o acceso autorizado a un canal de datos completo.
- No se cambia el workflow existente. Debe existir la acción de sincronización de TCGmatch incorporada en v0.1.6.

## Pruebas
- `npm test`: 25/25 pruebas superadas.
- `npm run build`: compilación TypeScript, Vite y service worker superados.
- `tests/celebrations-browser.mjs`: Chromium headless, viewport móvil 390x844, búsqueda CEL 005/025, nueve importes CLP contrastados con referencia pública, enlace exacto, ausencia de un botón para acabado único, carrito, simulación de ficha ausente y selección de múltiples acabados; sin errores JS ni desbordamiento horizontal.
- Pruebas reproducibles con catálogo TCGdex simulado utilizando respuestas reales archivadas; la fuente TCGmatch del caso nuevo es la ficha pública consultada. No se probó el flujo de cámara/OCR en un teléfono real en esta revisión.
- No se ha desplegado en el repositorio remoto: requiere subir el ZIP al repositorio existente y esperar el workflow.
- Prueba de regresión `tests/japanese-browser.mjs`: superada, incluyendo Mewtwo, Alakazam, ambas variantes japonesas de SV2a, M6a, cotización USD/CLP, carrito/CSV y reserva de imágenes.
