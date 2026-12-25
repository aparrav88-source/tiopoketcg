# tiopoketcg — v0.1.2 Alpha

Aplicación web estática React + TypeScript + Vite, enfocada en identificación y valorización de cartas Pokémon TCG. Diseñada para el repositorio público **aparrav88-source/tiopoketcg**, sin servidor propio y con clave personal opcional para la consulta japonesa de CardMochi.

## Inicio rápido

Requisitos: Node.js 22.13+ y npm.

```bash
npm ci
npm test
npm run dev -- --host 127.0.0.1
```

Abre la URL que muestra Vite. Para validar el compilado:

```bash
npm run build
npm run preview -- --host 127.0.0.1
```

No abras index.html con doble clic: la cámara, módulos y service worker necesitan HTTP local o HTTPS.

## Publicación en GitHub Pages

1. Inicia sesión en GitHub con **aparrav88-source**.
2. Crea un repositorio público vacío llamado **tiopoketcg** (sin README inicial). Si ya existe, no sobrescribas archivos sin revisar.
3. Descomprime el ZIP y abre una terminal dentro de la carpeta del proyecto (donde está package.json). No subas node_modules, dist ni public/ocr: se generan durante el build.
4. Ejecuta:

```bash
git init
git add .
git commit -m "Initial tiopoketcg v0.1.2 Alpha"
git branch -M main
git remote add origin https://github.com/aparrav88-source/tiopoketcg.git
git push -u origin main
```

5. En GitHub: Settings → Pages → Build and deployment → Source → GitHub Actions. El workflow de .github/workflows/deploy.yml compila, ejecuta pruebas y publica. En Actions puedes seleccionar el workflow y Run workflow si el primer push ocurrió antes de configurar Pages.
6. Comprueba que el workflow finaliza en verde. Abre https://aparrav88-source.github.io/tiopoketcg/ y autoriza la cámara si deseas escanear.

Alternativa sin terminal: en un repositorio vacío, carga los archivos descomprimidos mediante GitHub y conserva las rutas. Es imprescindible incluir .github/workflows/deploy.yml, package-lock.json y todos los archivos de src y public. La opción de arrastrar carpetas puede omitir directorios ocultos; comprueba la estructura.

## Uso

- Buscar por nombre, código (TWM, 30C), número (082/167) o ID de set.
- Escanear por cámara: encuadra toda la carta, evita brillos; pulsa Capturar. También puedes cargar JPG/PNG y usar las dos fotos de prueba.
- Corrige el código OCR si es necesario; confirma con Buscar. El numerador y denominador permiten filtrar colecciones, pero si hay coincidencias múltiples elige manualmente.
- Selecciona impresión/idioma y variante. Para japonés, usa su código propio (ej. SV6 049/101). Se verificaron las relaciones de Alakazam TWM 082/167 con SV6 049/101 y Mewtwo ex 30th 064/128 con M6a 055/103. No se generalizan a otros sets.
- Elige mercado y una oferta/referencia compatible; los precios internacionales no desglosados por idioma requieren aceptación explícita.
- Carrito: modifica cantidad, elimina y exporta CSV. Total estimado en CLP, conservación de los valores originales y exportación de la tasa y fecha de conversión.
- PWA: Chrome/Android → Instalar aplicación o Agregar a pantalla de inicio. Safari/iOS → Compartir → Añadir a pantalla de inicio. El shell se guarda al instalarse; catálogo actualizado requiere conexión. OCR se descarga desde el propio sitio y se almacena tras el primer uso; el carrito permanece en el navegador.

## Fuentes y límites

TCGdex: https://tcgdex.dev/rest/cards y https://tcgdex.dev/reference/card — catálogo y precios agregados. Cobertura depende de datos disponibles. El motor permite buscar varias generaciones, pero no certifica cobertura completa ni todos los códigos impresos; aliases conocidos + IDs de set + numeración.

La API fue consultada el 25/12/2026: EN sv06-082, EN 30th-064, ES sv06-082, ES 30th-064, ES-MX 30th-064, JA SV6-049. Precios TCGplayer/Cardmarket idénticos entre algunas versiones de idioma: se presentan explícitamente sin idioma confirmado. Cardmarket agregado no se atribuye a variantes cuando hay varias posibles. Los precios USD/EUR se convierten en CLP como referencias internacionales, no como cotizaciones chilenas. Frankfurter proporciona el tipo de cambio diario sin clave; si no responde se usa la última tasa verificada y se identifica como respaldo. Las referencias CLP son snapshots manuales de ofertas de tiendas, no cotizaciones en tiempo real.

El proyecto es independiente. Pokémon y sus cartas pertenecen a sus respectivos titulares. El logo y las fotografías de prueba fueron aportados por el usuario; antes de publicar confirma los derechos de uso de la identidad y fotos. El procesamiento local no guarda automáticamente fotos. Las consultas del catálogo sí usan servicios externos. No se incluyen claves privadas ni analítica.

## Estructura

- src/model.ts: normalización, variantes, precios, carrito y CSV.
- src/api.ts: adaptador TCGdex, búsqueda y referencias CLP.
- src/snapshots.json: respaldo de registros reales consultados.
- src/Scanner.tsx: cámara, galería, OCR Tesseract.js.
- src/main.tsx / style.css: interfaz.
- scripts/ocr-assets.mjs: prepara OCR local desde dependencias npm.
- scripts/service-worker.mjs: genera service worker con precaché.
- tests/: pruebas unitarias y guion Playwright.
- docs/: registro técnico de validaciones.

## Cambios v0.1.1

- Ficha con tabla de precios por idioma, mínimo, mercado y máximo.
- Conversión automática USD/CLP y EUR/CLP mediante https://api.frankfurter.dev/v2/rate/USD/CLP.
- El carrito calcula CLP al último tipo de cambio disponible. Conserva importes originales y su procedencia.
- CSV incluye CLP, moneda original, fecha y tasa de conversión. Se conservan los carritos existentes.
- No se atribuyen precios internacionales sin idioma confirmado a una lengua concreta.

## Cambios v0.1.2 — cartas japonesas

- Selecciona el idioma Japonés y el mercado Internacional. Las impresiones japonesas confirmadas muestran referencias TCGdex/Cardmarket cuando existen, en CLP; el idioma de las ofertas no está confirmado por esos datos agregados.
- Consulta PriceCharting mediante el enlace de la ficha japonesa. PriceCharting no se integra como proveedor automático: su API requiere suscripción y su permiso escrito para mostrar sus datos en sitios públicos. No se extraen sus precios del HTML.
- CardMochi es una opción de consulta del mercado de Japón, con plan gratuito para uso no comercial. Regístrate en https://cardmochi.com/api/, verifica el correo, crea tu propia clave en tu cuenta e introdúcela **solo** en la casilla de la app. No la compartas ni la subas a GitHub. Se mantiene en memoria hasta recargar/cerrar la app; se envía exclusivamente a CardMochi mediante HTTPS.
- Pulsa Consultar y confirma la versión exacta entre las coincidencias por idioma, colección y numeración. Si el proveedor no entrega un valor actual de Japón, la app no lo inventa. Se conserva la atribución, moneda y fecha originales. La consulta autenticada real requiere una clave de usuario; las pruebas automatizadas utilizaron una respuesta sintética.
- Si no deseas usar una clave, es posible ingresar un valor propio para el carrito personal. La fuente se etiqueta como referencia personal no verificada.
- Se incorpora JPY/CLP. Las referencias originales, el carrito existente y la exportación CSV se conservan. 
- Para actualizar el repositorio existente, sube el contenido del ZIP de actualización desde https://github.com/aparrav88-source/tiopoketcg/upload/main y confirma los cambios. No crees otro repositorio. Espera que Actions despliegue correctamente.
- Ver validación y límites en docs/VALIDACION-v0.1.2.md.
