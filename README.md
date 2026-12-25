# tiopoketcg — v0.1.5 Alpha

Aplicación web estática React + TypeScript + Vite para identificar y valorizar cartas Pokémon TCG. Destino: repositorio público aparrav88-source/tiopoketcg. No requiere servidor propio.

## Actualizar en GitHub Pages

1. Descarga y descomprime el ZIP de actualización.
2. Abre https://github.com/aparrav88-source/tiopoketcg/upload/main
3. Arrastra su contenido y confirma los cambios en la rama main; conserva las rutas.
4. En Actions revisa que termine en verde. Abre https://aparrav88-source.github.io/tiopoketcg/

No crees otro repositorio ni subas node_modules o dist. El ZIP v0.1.5 es una actualización sobre v0.1.4. No es necesario volver a configurar GitHub Pages ni el workflow existente.

## Uso y fuentes

- Escanea una carta con cámara móvil, sube una imagen o busca por código y numeración.
- Identifica idioma (inglés, español o japonés), edición y variante mediante el catálogo TCGdex. Sigue siendo necesario para la identidad e imágenes de la carta. No se muestran precios de otros proveedores obtenidos en el mismo catálogo.
- **Mercado internacional: TCGplayer.** Se usan exclusivamente sus referencias disponibles mediante TCGdex con fecha y valor original; conversión USD/CLP por Frankfurter. La API directa de TCGplayer no concede nuevas claves actualmente. Cuando el idioma del precio no esté confirmado, se identifica esa limitación y se solicita aceptación antes de valorizar. No se asigna un valor al idioma japonés si no existe un precio para esa impresión.
- **Mercado Chile: TCGmatch.** Se abre la ficha externa exacta de las cartas de prueba (Alakazam 082/167 y Mewtwo ex 064/128), o el catálogo en otros casos. El usuario puede registrar localmente un valor CLP consultado, con fecha y confirmación de edición, número, idioma y variante. No es una integración automática ni un dato verificado por esta aplicación; no se extraen precios del sitio.
- Ya no se presentan precios de otros sitios, incluidas las fuentes añadidas en v0.1.2. Si existían cartas en el carrito con otras referencias, las cartas y cantidades se conservan, pero los valores anteriores quedan excluidos de visualización, totales y CSV.
- El carrito contiene referencias seleccionadas, no realiza compras. Permite cambiar cantidades, eliminar cartas y exportar CSV.
- PWA: la aplicación se puede instalar desde el navegador móvil. Se necesita conexión para refrescar catálogo y precios.

## Desarrollo local

Requisitos: Node.js 22.13+ y npm.

```bash
npm ci
npm test
npm run dev
npm run build
npm run preview
```

No abrir index.html con doble clic. La cámara y los módulos requieren HTTP local o HTTPS.

## Verificación y limitaciones

Ver docs/VALIDACION-v0.1.5.md. TCGdex y las imágenes del catálogo pertenecen a sus respectivos titulares. Proyecto independiente no afiliado con Pokémon, TCGmatch ni TCGplayer. El logo y las fotografías de prueba fueron aportados por el usuario. No se incluyen claves privadas.

El tipo de cambio se actualiza cuando hay conexión; si falla se señala la tasa de respaldo. Se conservan datos reales del catálogo consultados el 25/12/2026 como respaldo, no como consulta en vivo.

## v0.1.4 — precios del catálogo Pokémon Japan

El mercado internacional sigue siendo exclusivamente TCGplayer. Para las impresiones japonesas se añade un respaldo diario de su categoría Pokémon Japan (ID 85) mediante TCGCSV, un servicio que exporta la API de TCGplayer y permite el uso de sus datos bajo sus pautas. No se consulta desde el navegador; GitHub Actions sincroniza los archivos estáticos. No se necesita servidor ni clave.

- Los datos se enlazan por código exacto de colección, categoría Pokémon Japan y número impreso con su denominador. Si alguno no concuerda, no hay precio asignado.
- Cada producto y acabado tiene una referencia independiente. Se exige selección en cartas japonesas con varias variantes; Poké Ball y Master Ball nunca se fusionan.
- Los dos conjuntos SV2A y M6A están incluidos como respaldo real del 25/12/2026. Cuando el nuevo workflow se ejecute, buscará otras colecciones japonesas con códigos y numeración compatibles; la cobertura completa no está garantizada. Si falla la sincronización, se mantienen los respaldos de la última ejecución exitosa disponibles.
- La fuente del mercado sigue siendo TCGplayer; TCGCSV solo es el canal de su exportación diaria. TCGmatch conserva el mismo funcionamiento de v0.1.3.
- La lectura OCR se ha ajustado para buscar primero el código en la franja inferior y comparar varias detecciones. Marca “La carta está en japonés” en el escáner si corresponde. Se comprueba la coherencia con el denominador y, si existe una sola colección japonesa de ese tamaño en el catálogo, se propone su código para confirmar. El acabado debe confirmarse manualmente.

### Actualizar el workflow (indispensable para actualización diaria)

La descarga incluye `.github/workflows/deploy.yml` actualizado, `scripts/sync-jp-prices.mjs` y `public/data/jp/`. Carga todas las carpetas y archivos del ZIP y verifica que el archivo en GitHub se actualizó:
https://github.com/aparrav88-source/tiopoketcg/blob/main/.github/workflows/deploy.yml

Si GitHub omitió la carpeta .github al arrastrar, en el archivo anterior presiona el lápiz (Edit), copia el contenido de `docs/deploy-v0.1.4.yml` incluido en este paquete y confirma los cambios en main. La acción se programa diariamente a las 21:25 UTC, después de la publicación habitual de TCGCSV. La primera sincronización completa puede tardar varios minutos. Los datos de respaldo de las dos colecciones estarán disponibles aun si la sincronización falla.

### Prueba local y documentación

`npm test`, `npm run build`. Consulta docs/VALIDACION-v0.1.4.md para los registros verificados y el procedimiento de prueba. Se puede ejecutar localmente una actualización con `node scripts/sync-jp-prices.mjs`; el script comprueba el timestamp del respaldo y reutiliza los datos de su caché. No repetir llamadas para el mismo respaldo diario.


## v0.1.5 — ficha unificada

- Se eliminan los selectores de idioma de impresión y mercado en la ficha; permanecen los idiomas del buscador para identificar el catálogo cuando se necesite. La variante es el único selector de consulta de precios. Si existe una sola variante, se selecciona automáticamente.
- Una tabla muestra español, inglés y japonés en CLP. Se identifica fuente y fecha por fila; si existen referencias por español de Europa y Latinoamérica se mantienen por separado. No se combinan estadísticas de proveedores ni se inventan mínimos/máximos. TCGplayer se obtiene automáticamente desde los canales ya configurados; TCGmatch sigue siendo un registro manual opcional, ahora persistente por edición, idioma y acabado.
- Las referencias TCGplayer cuyo idioma no esté confirmado aparecen en una fila independiente y no se repiten por traducción del catálogo. Se solicita confirmación antes de valorizarlas en el carrito.
- Las impresiones occidentales se consultan en paralelo por el mismo ID de catálogo, validando número y edición. Las equivalencias japonesas entre numeraciones diferentes se limitan a las cuatro correspondencias revisadas: Alakazam 082/167 ↔ SV6 049/101, Mewtwo ex 064/128 ↔ M6a 055/103, Pikachu 025/165 (151/SV2a) y Pikachu 052/128 ↔ M6a 046/103. Otros pares no se deducen por nombre o número. Para los demás conjuntos, se muestran las impresiones que puedan identificarse sin inferencias. No se confunde Reverse Holo genérica con Poké Ball o Master Ball.
- La imagen se comprueba antes de mostrarla. Si falta la imagen del catálogo se intenta el CDN de TCGplayer por ID de producto exacto, resolución alternativa, y cuando procede la imagen de una impresión relacionada confirmada con etiqueta explícita. Las imágenes genéricas no certifican idioma o acabado. Si no existe recurso válido se informa sin romper la ficha.
- Se mantienen cámara/OCR, carga de imagen, carrito persistente, exportación CSV, PWA e infraestructura gratuita. No hay nuevos operadores de mercado.
