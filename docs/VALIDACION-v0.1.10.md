# Validación v0.1.10 Alpha — 25 de diciembre de 2026 (Chile)

## Revisión estructural
- Catálogo TCGdex en inglés: 23.919 IDs y 221 colecciones.
- TCGplayer (exportación TCGCSV categoría Pokémon): 222 grupos procesados; 27.838 productos con precio de mercado, exportación del 25-12-2026 20:05:55 UTC.
- Índice secundario de identidad: 19.247 correspondencias únicas por edición, número y nombre; 198 colecciones con correspondencia de grupo. 2.559 IDs sin edición identificada, 682 sin número coincidente y 1.431 sin nombre coincidente; estos casos pueden seguir usando el SKU directo y fuentes disponibles. No se declaran 19.247 precios adicionales ni cobertura total. Las cartas de Pocket y ediciones sin producto físico no se tasan como cartas físicas.
- El índice respeta sufijos numéricos del nombre de TCGplayer cuando coinciden con el número oficial; normaliza nombres de colección contrastados entre los dos inventarios. Una coincidencia de nombre aislado no basta.
- TCGmatch es principal cuando informa cotizaciones por idioma; TCGplayer es respaldo. El acceso gratuito de TCGmatch todavía no permite garantizar el catálogo íntegro por idioma. La fila general no es un idioma confirmado; no se agrega al carrito. 
- El inicio muestra cinco novedades. La fecha exacta de alta del proveedor no está disponible: la línea base inicial usa lanzamientos recientes; el seguimiento diario registra IDs nuevos observados. No se filtran novedades para ocultar una carta que no tenga precio.

## Las mismas cinco cartas del home
Fichas obtenidas de TCGdex en vivo, exportación TCGplayer vía TCGCSV del 25-12-2026 y tipo de cambio de respaldo de 1 USD = 1.015,06 CLP (25-12-2026). Prueba del acabado estándar disponible, no de una venta efectiva.

| Carta | Colección / número | Variante | Mercado CLP | Producto TCGplayer |
|---|---|---|---:|---|
| Heracross | Delta Reign 001/103 | Normal | $132 | https://www.tcgplayer.com/product/727563 |
| Surskit | Delta Reign 002/103 | Normal | $183 | https://www.tcgplayer.com/product/727564 |
| Masquerain | Delta Reign 003/103 | Normal | $122 | https://www.tcgplayer.com/product/726510 |
| Cacnea | Delta Reign 004/103 | Normal | $122 | https://www.tcgplayer.com/product/727565 |
| Cacturne | Delta Reign 005/103 | Holofoil | $122 | https://www.tcgplayer.com/product/727566 |

- 40 pruebas automatizadas aprobadas, incluida la integridad de todos los 19.247 registros del nuevo índice y todas las variantes estándar verificadas de las cinco cartas iniciales.
- Compilación TypeScript/Vite y PWA aprobadas.
- Prueba Chromium: 5/5 fichas con precio y enlace dentro de la tabla; 5/5 con el SKU y las tarifas de TCGdex eliminados de la respuesta (recuperación mediante el índice completo). Total 10/10 comprobaciones.
- Prueba adicional de caída de detalle de una novedad con respaldo estático, Snorlax Holofoil con precio y Jumbo sin precio, Alakazam con precios TCGmatch y TCGplayer en sus idiomas, ausencia de cartas de prueba en inicio y ausencia de desbordes a 320/390 px. Imágenes y fallos de API simulados en navegador; se usan fichas reales capturadas y precios del export real, no valores inventados.
- La actualización no asegura precios para toda combinación de idioma/variante si la fuente no publica un valor o su identidad no puede verificarse.
- Automatización diaria: los pasos de generación del índice y respaldo de novedades se agregan al workflow. No hay servidor, claves ni nuevo gasto.
