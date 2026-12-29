# Validación v0.2.0 Alpha — 28 de diciembre de 2026

## Catálogo
Descarga real de índices de CardCorpus: en 25.323, es 17.434, es-419 2.363, ja 28.529; total 73.649 registros filtrados por idioma. No son 73.649 precios ni se promete cobertura universal. TCGdex como respaldo. Se verificaron endpoints de conjuntos, relaciones de contrapartes, precios, identificadores TCGplayer y CDN de imágenes. El catálogo puede tener ausencias/errores de origen.

## Pruebas
- 47 pruebas unitarias aprobadas (40 regresiones + 7 nuevas, incluidas 3 de contrato TCGmatch con respuestas simuladas; no autenticadas).
- Compilación TypeScript/Vite y generación service worker correctas.
- Chromium 133, emulación 390×844 vertical. Cinco fichas de inicio recuperadas, cinco imágenes abiertas en lightbox y cerradas, ausencia de scroll horizontal. Evento de gesto cancelado en emulación. Carrito agregado desde precio japonés, reabierto después de recargar y CSV descargado.
- OCR real en fotografía Mewtwo proporcionada: 064/128. El código de colección y la era quedaron por confirmar; la persona puede corregir el texto. No se certifica lectura automática de iconos/sellos ni cámara de iOS/Android real.
- Pikachu japonés SV2a 025/165 patrón Poké Ball: producto TCGplayer 566573, fuente vía CardCorpus 28-12-2026, USD 1 mínimo, USD 2,44 mercado, USD 12 máximo. En prueba CLP 1.015 / 2.478 / 12.186 con tipo de cambio de referencia utilizado por la app. Master Ball 566726 diferente; valor de mercado USD 216,93 en respuesta del mismo día; no se sustituyen los precios entre sí.
- Browser: respuestas externas obtenidas por curl en el momento de la prueba y entregadas al navegador con CORS para emulación reproducible. Los datos de origen no son inventados. No prueba conectividad directa en un iPhone físico.

## Las cinco novedades reales
El primer índice sin historial usa fechas de lanzamiento, no fechas inventadas de incorporación. Los tres promocionales EN tienen referencias Cardmarket pero no precios TCGplayer de su impresión en la respuesta consultada. Los dos japoneses no tienen archivos de marketplace/precio de ese set (HTTP 404). Los cinco muestran "Sin precio disponible" en las fuentes activas, no el valor de otro idioma ni de otra impresión. TCGmatch vivo aún no consultable mientras falte configurar credencial server-side.

| Carta | Número | Colección | Estado |
|---|---|---|---|
| Mega Zeraora ex | 089 | MEP | Sin precio TCGplayer verificable |
| Mega Darkrai ex | 090 | MEP | Sin precio TCGplayer verificable |
| Mega Dragonite ex | 091 | MEP | Sin precio TCGplayer verificable |
| Bellsprout (マダツボミ) | 001/078 | Aura Seeker M7 | Sin precio TCGplayer verificable |
| Weepinbell (ウツドン) | 002/078 | Aura Seeker M7 | Sin precio TCGplayer verificable |

Se comprobó cada ficha y no se cambió el criterio de novedades para seleccionar cartas antiguas con precios artificialmente. Se conserva fuente única de los tres valores y estado específico. Pendiente comprobar precio TCGmatch oficial de las cinco después de activar el Worker. El precio local histórico puede aparecer en fichas compatibles con las capturas previamente verificadas, fecha visible.

## Límites
La API oficial documentada permite búsqueda (1 crédito) y precio general (3 créditos si tiene datos; 1 si vacío), no idioma. Conector preparado con caché y cuota; requiere cuenta Cloudflare y llave propia. No se ha desplegado/autenticado ni se ha consumido ningún crédito de Alejandro. El Worker está disponible para revisión, no certificado en producción. No se promete cobertura por idioma en todas las cartas; donde la fuente no ofrece precio, se explicita. No se han alterado ni publicado el repositorio remoto o la versión activa.

### Regresión de Celebrations
La verificación de la ficha CEL EN 005/025 mostró las tres filas: Español CLP $5.000 / $7.625 / $10.000 y Inglés CLP $4.500 / $6.250 / $15.000 (captura TCGmatch del 25-12, fecha y link conservados); Japonés CLP $4.021 / $4.996 / $20.299 (TCGplayer vía CardCorpus del 28-12, copia holo estándar exacta; el set japonés registra también reverse holo y no se le asigna la referencia histórica de TCGmatch que no separa acabado). Esto corrigió el patrón general de metadatos de sello omitidos en una única impresión estándar vinculada explícitamente por idioma, no un parche por nombre.
