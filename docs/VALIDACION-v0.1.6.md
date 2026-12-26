# Validación tiopoketcg v0.1.6 Alpha

Fecha: 25 de diciembre de 2026, America/Santiago.

## Resultado
Consulta automática sin selector de idioma/mercado ni registro manual. Una fila por idioma, TCGmatch preferente y TCGplayer de respaldo con idioma verificable. Se conserva el precio publicado por el proveedor y la fuente/fecha de la captura. Todos los valores mostrados están en CLP; los internacionales se convierten utilizando Frankfurter.

## Evidencia de la lectura pública TCGmatch
Las páginas públicas de catálogo devolvieron HTTP 200 y contienen el mismo dato numérico por idioma visible en «Precio Mercado». Se comprobó que la tabla de Mewtwo y Alakazam coincide con las capturas facilitadas por Alejandro. No se extrajeron nombres de vendedores, datos de usuarios, páginas privadas, imágenes ni otros contenidos del sitio. El script guarda únicamente el dato económico, idioma, identidad de la carta, producto, catálogo y fechas.

| Carta / edición | URL pública | Producto TCGplayer | Mercado publicado por idioma |
|---|---|---|---|
| Mewtwo ex 064/128 30C | https://tcgmatch.cl/producto/catalogo/332261 | 716463 | Español $1.734; Inglés $1.750 |
| Alakazam 082/167 TWM | https://tcgmatch.cl/producto/catalogo/30332 | 550126 | Español $325; Inglés $400; Coreano $250 |
| Pikachu 025/165 MEW | https://tcgmatch.cl/producto/catalogo/31707 | 517033 | Español $750; Inglés $400 |
| Pikachu 052/128 30C | https://tcgmatch.cl/producto/catalogo/331504 | 716318 | Español $1.150; Inglés $1.350 |

Los archivos de precios conservan los tres valores de la fuente y la fecha exacta de captura. No se usa el valor mid de TCGmatch como precio de mercado. Se prueba la identidad por identificador de producto, código de edición, número/denominador e ilustrador. En tiempo de ejecución, la ficha debe compartir el producto y número exactos con TCGdex. El dato por idioma de TCGmatch corresponde al catálogo de la carta y no está segmentado por acabado. En las múltiples variantes se identifica como «Referencia de carta · acabado no desglosado». No se trasladan esos valores a un SKU de Poké Ball o Master Ball diferente. Las equivalencias entre Japón y Occidente siguen limitadas a los pares verificados.

Se verificaron 13 fichas públicas con precios diferenciados, incluidas las cuatro anteriores: español, inglés, japonés, coreano y chino aparecen entre los datos de arranque según la carta. En Fuecoco ex 015/128 se verificó también el enlace con TCGdex (producto 716448), y las filas japonés $800 y chino $2.000. La cobertura puede aumentar con descubrimiento acotado de páginas públicas; no se promete cobertura de todo el catálogo. El respaldo diario TCGplayer Japón de la versión anterior se mantiene intacto.
 
## Acceso y límites técnicos
- https://tcgmatch.cl/robots.txt permitió consultar rutas públicas de catálogo/ediciones; bloquea /api/. El script verifica esas reglas antes de cada sincronización y evita las rutas privadas. Se consultaron https://tcgmatch.cl/terminos-y-condiciones y https://tiendas.tcgmatch.cl/. No se ha obtenido una licencia o credencial de la API oficial de TCGmatch. El canal utilizado es la información factual de las páginas públicas, no una API oficial.
- Se verificó HTTP 401 para la API directa TCGplayer sin credenciales. Continúa el canal diario de TCGCSV para su catálogo japonés. No se atribuye un precio occidental agregado a un idioma no confirmado.
- Se limita a cuatro cartas prioritarias y ocho adicionales por sincronización diaria. Dos páginas públicas de edición como máximo y pausa entre peticiones. Ante HTTP 401, 403 o 429 se detiene la sincronización. No se garantiza que todos los productos o todas las ediciones estén disponibles o se actualicen cada día. La fecha de captura se muestra en cada referencia.
- GitHub Actions sincroniza y publica; no hay servidor propio ni proxy de terceros. El navegador no consulta TCGmatch directamente. El código no requiere credenciales; el workflow debe actualizarse para que se ejecute la sincronización. Las referencias entregadas son instantáneas, no los precios en vivo.

## Pruebas realizadas
- 24 pruebas unitarias superadas (Node test runner). Incluyen extracción solo de market, protección contra identidad errónea, verificación de reglas robots, exclusión de idioma no identificado, normalización dinámica, precedencia TCGmatch y conservación de variantes japonesas.
- Compilación TypeScript + Vite + PWA superada.
- Sincronización real de fichas públicas TCGmatch, incluida ampliación de 13 productos con valores efectivamente publicados.
- Chromium 133 en escritorio y ancho móvil 390 px: tests/japanese-browser.mjs, tests/search-browser.mjs y tests/fx-browser.mjs superados. Verifican tabla automática, referencia coreana, cambio de variante, carrito/CSV persistente, fuentes, USD/CLP, imágenes de respaldo y ausencia de desbordamiento horizontal. Catálogo TCGdex, tipo de cambio e imágenes se simularon para reproducibilidad de las pruebas de navegador; los datos TCGmatch de arranque eran los registros reales obtenidos. La cámara/OCR no se modificó ni se reprobó en un teléfono real.
- GitHub Pages de Alejandro todavía no se ha actualizado desde este entorno. El archivo se entrega listo para la publicación; no se afirma que ya esté desplegado.

