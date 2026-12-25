# tiopoketcg — v0.1.3 Alpha

Aplicación web estática React + TypeScript + Vite para identificar y valorizar cartas Pokémon TCG. Destino: repositorio público aparrav88-source/tiopoketcg. No requiere servidor propio.

## Actualizar en GitHub Pages

1. Descarga y descomprime el ZIP de actualización.
2. Abre https://github.com/aparrav88-source/tiopoketcg/upload/main
3. Arrastra su contenido y confirma los cambios en la rama main; conserva las rutas.
4. En Actions revisa que termine en verde. Abre https://aparrav88-source.github.io/tiopoketcg/

No crees otro repositorio ni subas node_modules o dist. El ZIP incluye los cambios acumulados de la versión anterior para actualizar desde v0.1.1 o v0.1.2.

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

Ver docs/VALIDACION-v0.1.3.md. TCGdex y las imágenes del catálogo pertenecen a sus respectivos titulares. Proyecto independiente no afiliado con Pokémon, TCGmatch ni TCGplayer. El logo y las fotografías de prueba fueron aportados por el usuario. No se incluyen claves privadas.

El tipo de cambio se actualiza cuando hay conexión; si falla se señala la tasa de respaldo. Se conservan datos reales del catálogo consultados el 25/12/2026 como respaldo, no como consulta en vivo.
