# Validación técnica v0.1.2 Alpha — 25/12/2026

## Consultas reales

- TCGdex: https://api.tcgdex.net/v2/ja/cards/SV6-049 — HTTP 200, Alakazam 049/101, Mask of Change. Cardmarket EUR promedio 0,28. El precio no identifica específicamente el idioma de las ofertas.
- TCGdex: https://api.tcgdex.net/v2/ja/cards/M6a-055 — HTTP 200, Mewtwo ex 055/103, 30th CELEBRATION. Cardmarket EUR promedio 0,23, mínimo 0,02; no hay TCGplayer. La API no devolvió imagen para esta carta; se muestra sin imagen.
- Frankfurter: https://api.frankfurter.dev/v2/rate/JPY/CLP — respuesta del 25/12/2026: 1 JPY = 6,2679 CLP. El tipo de cambio se actualiza si la consulta responde; de lo contrario se indica respaldo.
- PriceCharting: enlaces directos validados por catálogo para Alakazam y Mewtwo ex. No se descarga ni se reproduce el precio de PriceCharting. Consulta términos y API: https://www.pricecharting.com/api-documentation y https://www.pricecharting.com/terms-of-service.
- CardMochi: https://cardmochi.com/api/v1/meta/ respondió 200; búsqueda sin clave 401; preflight CORS 204 con Authorization permitido. Documentación/planes: https://cardmochi.com/api/. La consulta de precios con clave real no se verificó por falta de una clave autorizada. Se requiere cuenta propia; disponibilidad, precios y cuotas dependen del proveedor.

## Pruebas locales

- Compilación TypeScript/Vite y pruebas unitarias.
- Playwright: relación japonesa, fuente TCGdex, enlace a PriceCharting, respuesta sintética CardMochi, validación de versión, conversión JPY/CLP, carrito persistente y ausencia de clave persistida.
- Los importes de la respuesta sintética solo se usan en pruebas; no se incluyen como precios de mercado.
- Sin servidor propio. No se cambió el flujo de despliegue de GitHub Pages.
