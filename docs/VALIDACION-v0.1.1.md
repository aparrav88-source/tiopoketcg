# Validación v0.1.1 — 25 de diciembre de 2026

## API de conversión

Consultas HTTP reales desde el entorno de desarrollo (HTTP 200, Origin del sitio, CORS abierto):

- https://api.frankfurter.dev/v2/rate/USD/CLP → 1 USD = 1.015,06 CLP, fecha 2026-12-25.
- https://api.frankfurter.dev/v2/rate/EUR/CLP → 1 EUR = 1.085,13 CLP, fecha 2026-12-25.

Se incluye el último valor verificado de respaldo. La aplicación consulta la API al cargar y vuelve a hacerlo cada seis horas mientras permanece abierta. Si no responde, identifica la tasa guardada como respaldo y conserva su fecha.

## Pruebas

- npm test: 7/7.
- npm run build: aprobado.
- Chromium móvil 390×844: ficha, tabla por idioma y las referencias en CLP.
- Referencia USD 0,53: CLP 538; EUR 0,67: CLP 727.
- Carrito con 2 cartas de CLP 538: CLP 1.076. Persistencia tras recargar, CSV con CLP, original, tasa y fecha.
- Mercado chileno muestra los valores publicados sin conversión.
- No se detectaron errores JavaScript.

La prueba de navegador usó respuestas controladas de los registros consultados y las tasas verificadas, no el sitio público de producción. Se verificaron los archivos de la versión anterior contra el repositorio público y coincidieron. Publicación de esta actualización pendiente. Las ofertas CLP siguen siendo referencias estáticas. Las referencias internacionales sin idioma confirmado permanecen separadas.
