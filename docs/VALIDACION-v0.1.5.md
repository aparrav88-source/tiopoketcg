# Validación v0.1.5 — 25/12/2026

## Alcance
Actualización de v0.1.4. La consulta de mercado ya no depende de seleccionar idioma/mercado. El selector de variante conserva identidad de impresión y producto. Se mantienen las fuentes autorizadas TCGplayer y TCGmatch, sin integrar TCGlite ni otros mercados.

### Comprobaciones de datos reales
- TCGdex: se consultaron en, es, es-mx, ja para las impresiones identificadas; el Pikachu M6a-046 no tiene campo image y su ficha japonesa tiene acabado catalogado como normal, mientras TCGplayer Pokémon Japan tiene Holofoil (SKU 716848). Se prioriza el SKU del mercado para esa variante.
- 151: SV2a-025 y sv03.5-025 comparten número 025, denominador 165, ilustradora Naoyo Kimura y Pokédex 25. La ficha española Europa existe; el endpoint español Latinoamérica no devolvió esa impresión. No se supone una edición que no existe.
- 30.º aniversario: M6a-046 y 30th-052 tienen distinto número, coinciden en ilustrador Kazuki Minami y Pokédex 25. El precio occidental de producto 716318 no identifica idioma en TCGdex; se conserva una sola referencia sin idioma confirmado.
- Se conservan los precios de la exportación TCGplayer Pokémon Japan del 25/12/2026. La sincronización diaria de v0.1.4 no cambia. TCGCSV es el medio de distribución, no mercado adicional.
- CDN TCGplayer:
  - https://tcgplayer-cdn.tcgplayer.com/product/566573_400w.jpg: HTTP 200, JPEG 400 × 559; coincidencia visual con la carta de referencia compartida.
  - https://tcgplayer-cdn.tcgplayer.com/product/716848_400w.jpg: HTTP 200, JPEG 400 × 559; coincidencia visual con la carta de referencia compartida.
  - Producto 566726 (Master Ball): HTTP 403 en 200w, 400w y 600w. El mecanismo prueba las alternativas del catálogo; nunca presentará la imagen normal como acabado Master Ball confirmado.
- TCGmatch: no se verificó una API de precios pública. El registro de valores manuales requiere edición, idioma, variante y fecha; los datos permanecen en el navegador y no se publican globalmente. No se inventan precios ni se utiliza scraping.

### Pruebas
npm test: 18 pruebas unitarias (incluye las 14 anteriores y 4 de comparación, imágenes y referencias manuales).
npm run build: TypeScript + Vite + generación PWA.
Pruebas de navegador Chromium 133 superadas en ficha móvil y búsqueda de escritorio (tests/japanese-browser.mjs, tests/search-browser.mjs y tests/fx-browser.mjs). El guion tests/japanese-browser.mjs comprueba la interfaz en ancho de 390 px con respuestas simuladas de catálogo, cambio e imágenes; no sustituye validación en producción. Se puede ejecutar con Chrome/Chromium en una sesión local:

    npm run dev -- --host 127.0.0.1 --port 4176
    CHROMIUM_PATH=/ruta/chromium node tests/japanese-browser.mjs

## Limitaciones
No se confirma automáticamente una equivalencia entre todas las ediciones occidentales y japonesas. Si no existe correspondencia verificada, el idioma queda sin datos. Los valores en moneda local son estimaciones, no importes de compra. Las referencias manuales se mantienen localmente y no se refrescan solas. Las imágenes de respaldo pueden no mostrar el acabado exacto; la aplicación lo indica. No se ha certificado cada carta de todas las colecciones.

## Publicación
Descomprimir el ZIP y cargar directamente las carpetas y archivos de su raíz en https://github.com/aparrav88-source/tiopoketcg/upload/main (desde v0.1.4). Confirmar en main y esperar Actions. No subir dist, node_modules ni crear un repositorio nuevo. Al abrir la PWA, cerrar y volver a abrir si sigue mostrando 0.1.4. En la web, recargar para verificar el pie “v0.1.5 Alpha”.
