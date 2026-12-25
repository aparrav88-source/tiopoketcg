# Validación técnica — 25/12/2026

## Diagnóstico

- TCGdex https://api.tcgdex.net/v2/ja/cards/SV2a-025 y https://api.tcgdex.net/v2/ja/cards/M6a-046: HTTP 200, identidad válida, pero pricing.tcgplayer y pricing de las variantes sin dato. La última versión no puede asumir el precio de otra impresión o moneda.
- TCGCSV https://tcgcsv.com/faq y https://tcgcsv.com/docs: exportación de la API TCGplayer, actualización diaria, permiso implícito de uso y requisito de sincronización backend/estática, no peticiones directas desde la aplicación pública. Se respetan la marca de actualización, la caché, el User-Agent propio y la separación mínima entre peticiones. No se extrae contenido HTML de TCGplayer.
- Categoría 85 Pokémon Japan, endpoint https://tcgcsv.com/tcgplayer/categories. Los grupos 23599 (SV2a: Pokemon Card 151) y 24721 (M6a: MEGA Expansion 30th Celebration) tienen abreviaturas y denominadores coincidentes con el catálogo japonés.
- https://tcgcsv.com/last-updated.txt: 2026-12-25T20:05:55+0000.
- Se verificaron productos y precios de ambos grupos vía /tcgplayer/85/{groupId}/products y /prices. Los respaldos iniciales contienen 210 números de SV2A y 165 de M6A, incluidos números secretos por encima del total oficial.

| Código y número | Producto TCGplayer | Acabado | Market USD | CLP |
|---|---:|---|---:|---:|
| SV2A 025/165 | 566370 | Normal | 0,20 | 203 |
| SV2A 025/165 | 566573 | Poké Ball Pattern | 2,53 | 2568 |
| SV2A 025/165 | 566726 | Master Ball Pattern | 216,93 | 220197 |
| M6A 046/103 | 716848 | Holofoil | 1,05 | 1066 |

Fuente del cambio: Frankfurter, 25/12/2026, USD/CLP 1015,06. Importes estimados de mercado, no ofertas vigentes ni garantía de compra/venta.

## Validación técnica

- Compilación TypeScript/Vite exitosa.
- 14 de 14 pruebas unitarias: precios de variantes, SKU, edición y denominador, conversión CLP, filtros de fuentes, carrito y CSV.
- Prueba móvil Playwright: búsqueda SV2A 025/165 y M6A 046/103, confirmación de Poké Ball/Master Ball, selección de Holofoil, valores exactos CLP, carrito, ausencia de proveedores excluidos.
- La sincronización de los dos conjuntos se reprodujo en local a partir de respuestas HTTP reales capturadas sin volver a solicitar los archivos. Se identificaron 126 posibles pares de códigos de colección, de 204 sets japoneses del catálogo; no se descarga ni se publica automáticamente una coincidencia si falta una correspondencia exacta. La ejecución completa en GitHub no pudo verificarse desde aquí: queda pendiente el primer despliegue.
- Se conserva el respaldo de las dos colecciones aunque la descarga diaria falle. En modo offline, el PWA permite la última copia de precio disponible y conserva la fecha original. El precio diario es referencial, no un dato en tiempo real.
- El sistema nunca adivina una variante a partir del número. La identidad de una carta japonesa no se usa para asignar precios de una impresión inglesa.

- OCR con las dos fotografías reales aportadas por el usuario, mediante navegador móvil y Tesseract.js: tras marcar el idioma japonés, se reconocieron los números 025/165 y 046/103. La comprobación del denominador con el catálogo (respuestas de catálogo reproducidas en prueba) permitió proponer SV2A JP 025/165 y M6A JP 046/103. El código sugerido y el acabado deben confirmarse por el usuario. Las imágenes de prueba no se redistribuyen en el ZIP.
