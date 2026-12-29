# tiopoketcg v0.2.0 Alpha

Aplicación PWA de identificación y valorización referencial de cartas Pokémon TCG, mantenida para Alejandro. React + TypeScript + Vite, Tesseract.js local, CardCorpus principal para identificación, TCGdex respaldo. Identidad turquesa existente.

## Publicación
Guía paso a paso: [docs/PUBLICACION-v0.2.0.md](docs/PUBLICACION-v0.2.0.md).
Especificación maestra: [docs/PROMPT-MAESTRO-v0.2.0.md](docs/PROMPT-MAESTRO-v0.2.0.md).
Resultados: [docs/VALIDACION-v0.2.0.md](docs/VALIDACION-v0.2.0.md).

## Desarrollo
Requiere Node 22 o superior.
```sh
npm ci
npm test
npm run build
npm run preview
```
El build incluye OCR local y service worker. En Inicio y Buscar, Escanear carta abre la cámara y solicita enfoque continuo si se admite y analiza automáticamente una fotografía fija de alta resolución cuando está disponible o el fotograma más nítido de una ráfaga, mientras que Subir foto abre el selector de imágenes e inicia la lectura. Se analiza la imagen completa y zonas superpuestas, sin marco de recorte obligatorio ni pasos manuales para el reconocimiento automático. La lectura termina al corroborar el número y hay una opción Tomar foto dentro del escáner como respaldo, con OCR inmediato. Si existe ambigüedad, se muestran coincidencias o se permite corregir el código. El índice compacto de CardCorpus incluido permite búsqueda inmediata; GitHub Actions tiene una sincronización diaria a las 21:25 UTC y también al publicar cambios. Inicio muestra la última actualización del catálogo; las cinco novedades sólo cambian cuando hay altas o lanzamientos nuevos. El respaldo Pokémon Japan de TCGplayer vía TCGCSV se sincroniza con las colecciones de CardCorpus y TCGdex y se usa también en las fichas CardCorpus. `node scripts/sync-cardcorpus.mjs` actualiza la metadata, respetando la última descarga si falla una fuente. Las cotizaciones se consultan bajo demanda, no por cada tecla ni al cargar el home.

## Fuentes y límites
- CardCorpus, datos CC BY 4.0: https://github.com/cardcorpus/pokemon-card-dataset. Índice transformado y compactado. Las imágenes se refieren a su CDN; ilustraciones y marcas pertenecen a sus titulares.
- TCGdex: https://tcgdex.dev (respaldo).
- TCGplayer vía CardCorpus / TCGCSV: valores originales USD, producto exacto, fecha y enlace. No se mezcla una cotización internacional general con una por idioma.
- TCGmatch: prioridad para datos específicos de idioma de las capturas verificadas conservadas; conector API REST opcional, no activado de fábrica. El endpoint de precio oficial entrega una referencia general CLP, no un desglose por idioma. Ver documentación oficial: https://developers.tcgmatch.cl/docs/referencia/marketplace.
- Frankfurter: conversión a CLP, fecha del cambio visible y último cambio válido de respaldo.
- No TCGlite, PriceCharting ni Cardmarket en las cotizaciones mostradas. No hay datos inventados ni precios asignados a cartas similares.
- Sin compra real ni pagos: carrito de valorización, persistente en el dispositivo, exportable a CSV. Admite referencias verificadas de mercado general con idioma no desglosado. Volver al inicio desde la ficha refresca las novedades y limpia la búsqueda, sin borrar el carrito.
- PWA conserva el shell sin conexión; datos e imágenes no consultados requieren Internet.
