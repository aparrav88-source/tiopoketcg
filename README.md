# tiopoketcg — v0.1.10 Alpha

Aplicación web estática React, TypeScript y Vite para identificar y consultar valores de cartas Pokémon TCG. Repositorio de destino: aparrav88-source/tiopoketcg. Conserva cámara móvil, OCR, imágenes, búsqueda, variantes, carrito persistente, CSV, PWA y estilo turquesa.

## Instalar la actualización

1. Descarga y descomprime el ZIP. Abre https://github.com/aparrav88-source/tiopoketcg/upload/main
2. Arrastra **el contenido** del ZIP (archivos y carpetas, no la carpeta exterior). Conserva rutas y carpetas. Confirma los cambios en main. Si el navegador omite la carpeta oculta .github, sigue el paso siguiente.
3. Abre https://github.com/aparrav88-source/tiopoketcg/blob/main/.github/workflows/deploy.yml, pulsa el lápiz y reemplaza el contenido completo por el de docs/deploy-v0.1.10.yml del ZIP. Si ya está actualizado, no es necesario repetirlo. Confirma en main.
4. En Actions, abre «Publicar en GitHub Pages» y espera que termine en verde. Si no se inicia, usa Run workflow. La primera sincronización puede tardar varios minutos. Si alguna fuente externa falla, se mantienen los últimos datos comprobados con su fecha.
5. Abre https://aparrav88-source.github.io/tiopoketcg/; comprueba el pie v0.1.10 Alpha. Recarga o vuelve a abrir la PWA si conserva la versión anterior.

No crear otro repositorio ni subir node_modules, dist, cachés o claves. El ZIP es una actualización sobre v0.1.9; conserva los catálogos previamente cargados; no elimina el carrito del dispositivo.

## Qué cambia en el catálogo

La búsqueda sigue consultando los catálogos públicos TCGdex inglés, español europeo, español latinoamericano y japonés. El respaldo TCGplayer ya no se limita a cartas de ejemplo.

- Exportación de todos los grupos de la categoría Pokémon de TCGplayer distribuidos por TCGCSV: 222 de 222 colecciones procesadas, 27.838 productos con número y referencia de mercado positiva, según captura del 25-12-2026. Se empaqueta en 32 archivos estáticos que se consultan por ID de producto exacto; no se descarga todo el catálogo en el teléfono. La edición, número físico y acabado se validan. El respaldo se actualiza diariamente.
- Pokémon Japan: 123 coincidencias únicas de código de colección entre TCGdex y TCGplayer; 120 colecciones con coincidencias de numeración verificadas, 11.698 números de carta con precio de alguna variante. Tres colecciones no admitieron una correspondencia segura. Se incluyen 16 archivos agrupados para carga inicial; el workflow actualiza sus datos diariamente.
- TCGdex también proporciona las referencias agregadas de TCGplayer en el detalle de una carta, con identificador de producto, fecha y moneda; se usan cuando corresponden y son más recientes.
- La tabla jamás atribuye una referencia agregada a un idioma. Cuando no hay precios específicos por idioma pero sí un precio general de la variante, aparece una fila «Mercado general» en la misma tabla con su fuente, fecha, mínimo, mercado y máximo cuando existan; el USD se convierte a CLP con el tipo de cambio de referencia visible. El valor general no se suma al carrito, porque no certifica el idioma. La tabla mantiene guiones en las filas que no tienen valor confirmado.
- Se respeta TCGmatch como primera fuente para los valores por idioma, con respaldo TCGplayer. Sus fichas públicas siguen sincronizándose de manera incremental, sin claves, servidor ni API privada. Actualmente hay 16 referencias locales incluidas; no se afirma cobertura total de TCGmatch. La documentación oficial https://developers.tcgmatch.cl/ indica un plan gratuito de 1.000 créditos mensuales y no incluye desglose de precios por idioma. El precio general por carta consume 3 créditos cuando está disponible. Para cubrir todo su catálogo de manera automática por idioma hace falta acceso autorizado a un feed amplio.
- El mercado muestra «Sin precio disponible» cuando no hay precio verificable para esa impresión, variante o idioma. Los mínimos y máximos que la fuente no informa conservan guiones. Si falla una consulta, se indica que la consulta está incompleta.
- Se conservan las correcciones de la numeración de Celebrations: Classic Collection, las variantes físicas diferenciadas, las imágenes alternativas de TCGdex/TCGplayer, el carrito y CSV. Las referencias de carrito no autorizadas de versiones anteriores se excluyen de la valorización sin borrar la colección.

## Corrección de raíz en v0.1.10

La aplicación consulta primero la identidad de producto publicada en el detalle. Si falta el SKU, consulta un índice secundario propio, regenerado diariamente desde todo el catálogo TCGdex inglés y todos los productos con mercado de TCGplayer. Valida la edición, el número (incluido denominador si consta) y el nombre inglés normalizado; no usa coincidencia difusa ni copia precios entre variantes especiales. La identificación validada se aplica también a la misma edición occidental localizada cuando coinciden el ID, edición y numeración. La captura inicial relacionó 19.247 de 23.919 IDs ingleses, en 198 colecciones con correspondencia de grupo. El resto no constituye automáticamente una falta de precio: también se intenta consultar sus IDs directos y las fuentes originales. Incluye cartas digitales y otras colecciones sin correspondencia física verificable.

Se restauró la tabla única: «Mercado general» es una referencia dentro de esa tabla cuando no hay una cotización local inglesa o española verificada, no una fila de idioma inventado. Por seguridad no agrega al carrito una referencia cuyo idioma no está desglosado. Los valores con idioma confirmado mantienen fuente, fecha, enlace y botón Agregar. Si falla el detalle en vivo, una coincidencia exacta de búsqueda puede conservar su ficha y recuperar los precios; existe una copia fechada de las cinco novedades como respaldo adicional.

## Novedades en Inicio

Inicialmente se muestran cinco cartas del lanzamiento más reciente verificado entre los catálogos TCGdex en inglés y japonés. No se afirma que esas cinco sean los últimos registros creados por el proveedor. El historial toma una línea base de ambos catálogos completos; la tarea diaria detecta IDs nuevos, conserva las cinco incorporaciones más recientes observadas y completa con lanzamientos si faltan. Los registros nuevos muestran la fecha de detección. No existe una lista cronológica de incorporaciones de TCGmatch verificada y accesible para esta integración; no se inventa. El inicio presenta las cinco novedades únicamente: no muestra cartas ni fotografías de prueba.

## Automatización gratuita

El workflow de GitHub Pages se ejecuta diariamente, también al publicar cambios o manualmente. Usa caché para conservar el último dato y evitar repetir las peticiones cuando el proveedor no ha actualizado el export. TCGCSV se consulta únicamente desde el proceso de compilación, no desde el navegador. Se detiene ante limitaciones de acceso. El sitio sigue siendo estático; no necesita servidor de pago. Los valores tienen su fecha de fuente y no se presentan como tiempo real.

## Desarrollo local

    npm ci
    npm test
    npm run build
    npm run preview

Node.js 22.13+ y npm. No abrir index.html con doble clic.

Scripts: sync-tcgplayer-catalog.mjs (todas las colecciones occidentales disponibles), sync-jp-prices.mjs y pack-jp-prices.mjs (Japón), sync-recent.mjs (novedades), sync-match-prices.mjs (referencias locales acotadas). No repetir las consultas el mismo día. Ver docs/VALIDACION-v0.1.10.md.

Proyecto independiente, no afiliado a Pokémon, TCGdex, TCGmatch ni TCGplayer. No realiza compras. El logo y las fotografías de prueba son del usuario.
