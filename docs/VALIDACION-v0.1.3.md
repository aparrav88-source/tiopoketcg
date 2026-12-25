# Validación técnica — tiopoketcg v0.1.3 Alpha, 25/12/2026

## Proveedores autorizados en la interfaz

- TCGplayer: la API oficial no admite nuevas solicitudes de acceso (https://docs.tcgplayer.com/docs/getting-started). Los precios internacionales, cuando existen, se obtienen de la propiedad pricing.tcgplayer de la API TCGdex. No se usa Cardmarket.
- TCGmatch: las dos páginas externas verificadas corresponden a las cartas europeas/occidentales de prueba:
  - https://tcgmatch.cl/producto/696dd34be23665682487953c (Alakazam SV06 082/167)
  - https://tcgmatch.cl/producto/catalogo/332261 (Mewtwo ex 30th 064/128)
  - https://tcgmatch.cl/cartas (catálogo general).
  No se encontró una API pública documentada que permita consultar automáticamente los precios de su marketplace. Sus términos se revisaron en https://tcgmatch.cl/terminos-y-condiciones. El ingreso local de precios de TCGmatch requiere confirmación y conserva la fecha, moneda, idioma y variante; no se declara precio comprobado por la aplicación.
- TCGdex continúa como catálogo de cartas, con precios TCGplayer cuando están disponibles. No se cambia el motor OCR ni el workflow de Pages.
- Para japonés, si no existe precio de los proveedores seleccionados, se muestra sin información. No se recupera el precio de la impresión occidental ni de otro proveedor.
- Carritos previos: se conserva el dato original en el almacenamiento del usuario, pero las referencias de proveedores excluidos no se muestran, no se incluyen en el total y no se exportan. Sí se conserva en CSV la identidad y cantidad de las cartas que estaban guardadas.
- No se encontró una integración denominada TCGlite en el código anterior. La restricción se aplicó a todas las fuentes de precios excepto TCGplayer y TCGmatch.

## Pruebas

- npm test: 10 de 10 pruebas.
- npm run build: compilación exitosa TypeScript/Vite.
- Prueba de navegador móvil: precios TCGplayer convertidos a CLP a partir del respaldo real TCGdex con API simulada, enlace TCGmatch correcto, registro manual de valor sintético, exclusión de referencias antiguas de interfaz y total, y ausencia de precios japoneses cuando no hay datos. Pruebas de CSV y filtro de fuentes.
- El importe de registro manual empleado en pruebas es sintético, no un precio comercial comprobado.
- No se publicó esta versión desde el entorno de desarrollo: se entrega el ZIP para publicar en la rama main.
