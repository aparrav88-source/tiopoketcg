# tiopoketcg — v0.1.8 Alpha

Aplicación web estática React, TypeScript y Vite para identificar y consultar valores de cartas Pokémon TCG. Destino: aparrav88-source/tiopoketcg en GitHub Pages. Conserva cámara móvil, OCR, carga de imagen, búsqueda, variantes, carrito persistente, exportación CSV y PWA.

## Actualización desde v0.1.6 o v0.1.7

1. Descarga y descomprime el ZIP. Abre https://github.com/aparrav88-source/tiopoketcg/upload/main
2. Arrastra los archivos y carpetas de la raíz del ZIP al repositorio (no la carpeta que los contiene). Confirma en main.
3. Importante: verifica https://github.com/aparrav88-source/tiopoketcg/blob/main/.github/workflows/deploy.yml. Debe incluir «Sincronizar referencias públicas TCGmatch». Si GitHub no subió la carpeta oculta .github, abre ese archivo, pulsa el lápiz, pega el contenido de docs/deploy-v0.1.6.yml incluido en el ZIP, y confirma los cambios.
4. Abre Actions y espera que termine «Publicar en GitHub Pages». Si se requiere, ejecuta Run workflow en esa acción.
5. Abre https://aparrav88-source.github.io/tiopoketcg/ y comprueba el pie v0.1.8 Alpha. Si la PWA muestra una versión antigua, ciérrala y vuelve a abrir o recarga la web.

No crear otro repositorio, ni subir node_modules, dist, archivos privados o cachés. No se modifica la configuración existente de GitHub Pages.

## Consultar precios

- Si varias colecciones comparten el número impreso, selecciona la edición adecuada. Las 25 reediciones de Celebrations: Classic Collection tienen un índice verificado de numeración física separado de sus ID internos. Busca 4/102 para ver ambas ediciones de Charizard o CCC 4/102 para la reedición.

- Busca o escanea una carta y selecciona su variante solo si existe más de una. Cuando hay un único acabado registrado, se muestra como texto y se consultan los precios automáticamente. La tabla presenta español, inglés y japonés, y añade todos los demás idiomas que consten en las fuentes para esa carta.
- TCGmatch es la fuente preferente. Sus valores numéricos publicados por idioma (mínimo, mercado y máximo) se obtienen de las fichas públicas del catálogo, no de una API privada. Se conserva el valor de mercado publicado; nunca se sustituye por la mediana o una oferta individual.
- TCGplayer es el respaldo cuando hay una referencia con idioma verificado. Se conservan los datos japoneses de TCGplayer Pokémon Japan distribuidos por TCGCSV. Los importes USD se convierten a CLP con Frankfurter y fecha/tasa visible. Las referencias TCGplayer de idioma indeterminado ya no aparecen.
- Cuando TCGmatch no desglosa sus precios por acabado, el valor se señala explícitamente como referencia de carta, no como precio exacto de la variante. Si la variante/producto no corresponde, se deja sin dato. Los precios y el significado de una referencia general se mantienen en carrito y CSV.
- Los guiones significan que no hay datos verificables disponibles en la aplicación. Si no existe una ficha TCGmatch sincronizada, se distingue de una ficha cuya variante o idioma no tiene precios. No se inventan mínimos/máximos ni se mezclan ediciones o idiomas.
- Las antiguas referencias de ingreso manual y de idioma indeterminado se conservan como cartas/cantidades del carrito, sin valorización ni precio exportado. No se borra el historial del navegador.
- La imagen se comprueba mediante TCGdex o TCGplayer por producto; las imágenes de respaldo pueden no reproducir el acabado específico. Se mantiene la identidad gráfica propia y no se usa el logo de terceros.

## Actualización automática gratuita

El workflow conserva la sincronización diaria de TCGplayer Japan y añade la lectura acotada de fichas públicas TCGmatch una vez al día. Se incluyen 16 referencias verificadas de arranque, incluidas las cuatro cartas de prueba. El proceso descubre enlaces públicos de ediciones (hasta dos páginas por ejecución) y actualiza hasta siete fichas prioritarias y ocho adicionales, con espera entre cada petición y caché. Se priorizan nuevos registros o los más antiguos; se detiene ante bloqueo o limitación de acceso. Se comprueba robots.txt; no se llama a rutas /api ni a fuentes privadas, no se requiere clave, cuenta o servidor.

La aplicación descarga los archivos estáticos de su propio GitHub Pages. Si un proveedor no responde, se mantiene el último dato comprobado, con fecha de captura. La cobertura de TCGmatch se amplía gradualmente y no incluye todo el catálogo desde el primer día. El servicio público puede cambiar, por lo que no es una integración oficial de API ni ofrece tiempo real o garantía de disponibilidad. Si se necesitara cobertura completa o mayor frecuencia, se debe acordar un canal autorizado con TCGmatch.

## Desarrollo local

    npm ci
    npm test
    npm run dev
    npm run build
    npm run preview

Node.js 22.13+ y npm. No abrir index.html con doble clic.

Para una sincronización local controlada: node scripts/sync-match-prices.mjs. No repetir consultas si ya se ejecutaron ese día. Ver docs/VALIDACION-v0.1.6.md para registro anterior y limitaciones. Ver docs/VALIDACION-v0.1.8.md para la corrección de Charizard y numeración de las 25 reediciones de Celebrations: Classic Collection.

Proyecto independiente, no afiliado a Pokémon, TCGmatch ni TCGplayer. No realiza compras. El logo y fotografías de prueba son los aportados por el usuario. 
