# Registro de validación — 25 de diciembre de 2026

## API verificada

Se ejecutaron peticiones HTTP a https://api.tcgdex.net/v2/ con los resultados:

| Ruta | HTTP | Resultado |
|---|---:|---|
| en/cards/sv06-082 | 200 | Alakazam, Twilight Masquerade 082/167 |
| en/cards/30th-064 | 200 | Mewtwo ex, 30th Celebration 064/128 |
| es/cards/sv06-082 | 200 | Impresión española de Alakazam |
| es/cards/30th-064 | 200 | Impresión española de Mewtwo ex |
| es-mx/cards/30th-064 | 200 | Impresión latinoamericana de Mewtwo ex |
| ja/cards/SV6-049 | 200 | Impresión japonesa de Alakazam, 049/101 |
| es-mx/cards/sv06-082 | 404 | Impresión no disponible en catálogo |
| ja/cards/30th-064 | 404 | No es el identificador japonés de la carta |
| en/sets/sv06 | 200 | Set oficial de 167 cartas |
| en/sets/30th | 200 | Set oficial de 128 cartas |
| ja/sets/SV6 | 200 | Set oficial de 101 cartas |

El código TWM corresponde a sv06 (con cero), no sv6. La consulta localId=082 y name=Alakazam respondieron HTTP 200. Se observó Access-Control-Allow-Origin: * en respuestas del proveedor.

### Valores de la API

- Alakazam EN: TCGplayer Holofoil USD 0,27 y Reverse Holofoil USD 0,32; Cardmarket promedio agregado EUR 0,15 (sin desglose fiable por variante), variante cosmos EUR 3,58. Actualización 25/12/2026.
- Mewtwo ex EN: TCGplayer Holofoil USD 0,53; Cardmarket promedio EUR 0,67. Los mismos valores aparecieron para ES-MX; no es evidencia de un precio específico por idioma.
- Alakazam JA SV6-049: Cardmarket promedio EUR 0,28, TCGplayer sin precio. Idioma del precio no confirmado por la API.
- Ofertas CLP: se muestran como referencias estáticas, no como cotizaciones de mercado ni ventas realizadas. Las ofertas sin stock se marcan como agotadas. Ver URL por oferta en src/api.ts.

Los datos de respaldo están en src/snapshots.json, sin estimaciones inventadas.

## Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| npm test (4 casos unitarios) | Aprobada |
| npm run build (TypeScript + Vite + PWA) | Aprobada |
| Navegador Chromium, viewport móvil 390×844 | Inicio y carrito funcionales |
| Navegador: sumar, recargar y recuperar carrito | Aprobada |
| Navegador: descarga CSV | Aprobada |
| OCR Tesseract.js en Chromium, foto suministrada Alakazam | 082/167 detectado |
| OCR Tesseract.js en Chromium, foto suministrada Mewtwo ex | 064/128 detectado |
| Navegador: búsqueda por TWM EN 082/167, ficha, cambio de variante | Aprobada usando respuestas de catálogo controladas |
| Navegador: vínculo de impresión japonesa SV6-049 | Aprobada usando respuestas de catálogo controladas |
| Cámara física Android/iOS, instalación PWA en móvil real | Pendiente |

La numeración se detectó en ambas fotos, pero no se obtuvo de manera fiable el código completo de expansión/idioma. La aplicación exige confirmar la detección y permite corregirla. La prueba de interfaz del catálogo utilizó snapshots de las respuestas reales, porque la conectividad directa del navegador de pruebas no estaba garantizada. Las respuestas HTTP sí fueron verificadas aparte.

## Protocolo de aceptación tras publicar

1. Abre la URL HTTPS en teléfono Android y iPhone.
2. Escanear carta → Abrir cámara → permitir acceso → encuadrar carta → Capturar; comprobar número correcto.
3. Repetir con iluminación natural, sin brillo y con fundas.
4. Buscar TWM EN 082/167, 30C EN 064/128 y SV6 049/101. Revisar expansión, imagen, idioma y numeración.
5. Cambiar variantes y mercado; confirmar que no se asigna precio de otro idioma y que las referencias chilenas muestran fecha y estado.
6. Agregar carta, cambiar cantidad, cerrar y reabrir. Exportar CSV.
7. Instalar PWA, probar reinicio y modo offline (carcasa y carrito; no se espera catálogo actualizado sin red).

## Límites de esta Alpha

No hay proveedor gratuito validado de precios chilenos en vivo ni de precios internacionales exactos para todos los idiomas. No hay equivalencia japonesa verificada de Mewtwo ex ni cobertura certificada de códigos históricos. Las cartas de muestra se incluyen por solicitud del usuario; se deben revisar sus derechos para publicación pública. El repositorio no fue creado ni publicado: se entrega preparado para su propietario.
