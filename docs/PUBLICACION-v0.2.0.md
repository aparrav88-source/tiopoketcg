# Publicar tiopoketcg v0.2.0 Alpha

## 1. Conservar el respaldo
El ZIP es el código completo, no un parche. Mantén el repositorio actual **aparrav88-source/tiopoketcg** y su historial; no crees otro. Descarga el ZIP anterior o crea un tag de respaldo antes de actualizar. El carrito usa la misma clave de almacenamiento y se conserva para quien mantenga el mismo navegador y URL.

## 2. Actualizar (recomendado con GitHub Desktop en Windows)
1. Descarga y descomprime tiopoketcg-v0.2.0-alpha.zip en una carpeta.
2. Si aún no lo tienes, instala GitHub Desktop desde https://desktop.github.com/ e inicia sesión como aparrav88-source.
3. File > Clone repository > URL: https://github.com/aparrav88-source/tiopoketcg. Selecciona una carpeta local y la rama main. Si ya tienes una copia, usa Fetch origin / Pull origin.
4. Copia el contenido descomprimido a la carpeta clonada (la raíz contiene package.json, src, public, scripts, tests, worker y .github). Reemplaza los archivos coincidentes. **No borres la carpeta oculta .git.** No copies node_modules, dist ni claves; no van incluidas.
5. En GitHub Desktop verifica Changes. Escribe "tiopoketcg v0.2.0 Alpha" como resumen, Commit to main y Push origin. GitHub Desktop puede pedir permiso para actualizar un workflow; concede el permiso a tu propia cuenta si corresponde. Alternativamente edita el archivo .github/workflows/deploy.yml desde GitHub web usando docs/deploy-v0.2.0.yml.
6. Abre https://github.com/aparrav88-source/tiopoketcg/actions. Espera hasta que Publicar en GitHub Pages termine en verde. Si no se inicia, en Settings > Pages, confirma Source: GitHub Actions; luego en Actions, Run workflow, main.
7. Abre https://aparrav88-source.github.io/tiopoketcg/ y comprueba el pie "v0.2.0 Alpha". Si ves una versión vieja, recarga, cierra y vuelve a abrir la PWA. No borres almacenamiento local: perderías el carrito.

Si usas la web de GitHub en vez de Desktop, sube carpetas y archivos sin crear un nivel adicional, en varios lotes si GitHub limita el número de archivos. El workflow .github se puede reemplazar con el botón del lápiz en https://github.com/aparrav88-source/tiopoketcg/blob/main/.github/workflows/deploy.yml. El archivo docs/deploy-v0.2.0.yml contiene la misma configuración. No subas el ZIP comprimido al repositorio.

## 3. Activar TCGmatch (opcional pero recomendado)
La aplicación funciona sin esta configuración. GitHub Pages es estático y no puede proteger una llave de API. **Nunca pongas la llave en el código, en GitHub, en variables VITE_ ni en el chat.** Se entrega un Worker de Cloudflare que mantiene el secreto fuera del navegador. Usa el plan Free, Durable Object SQLite y sus límites. No contrates un plan de pago para esta implementación.

Desde PowerShell, en la carpeta clonada, con Node instalado:
```powershell
cd worker
npx wrangler login
npx wrangler deploy
npx wrangler secret put TCGMATCH_API_KEY
```
Cuando Wrangler solicite el valor, pega tu llave de TCGmatch en la terminal. No la coloques en un comando ni la guardes en el repositorio. Copia la URL HTTPS workers.dev que devuelve deploy. En public/tcgmatch-config.json coloca únicamente la URL del Worker, ejemplo de formato (reemplazar):
```json
{"endpoint":"https://NOMBRE-DE-TU-WORKER.TU-SUBDOMINIO.workers.dev"}
```
Guarda, commit y push. Al abrir una carta cuya impresión esté confirmada, se consulta el Worker automáticamente y la referencia general se incorpora en la misma tabla. El botón permite reintentar. El Worker limita el origen del navegador a https://aparrav88-source.github.io; CORS no autentica clientes, por eso existe también un límite de consumo persistente. No lo pruebes reenviando tu llave a terceros.

La documentación de TCGmatch indica 1 crédito por búsqueda y 3 por precio con datos (1 si vacío). Se reservan 4 por consulta nueva hasta 900 al mes, máximo conservador de 225 consultas nuevas de dos llamadas, dejando 100 créditos para otros usos. Caché positiva de 24 horas; negativa de 1 hora. Si se usa la misma llave en otros servicios, pueden consumir la cuota antes. Nunca se deduce un idioma del precio general. La API de TCGmatch y el despliegue Cloudflare **no fueron probados con una llave real**; antes de habilitarlo al público, confirmar identidad, tasa y créditos con una consulta real. La documentación y el contrato fueron validados; unit tests simulan las respuestas oficiales. Cloudflare Free tiene límites: https://developers.cloudflare.com/durable-objects/platform/pricing/.

## 4. Instalar en smartphone
Android Chrome: menú > Agregar a pantalla de inicio / Instalar. iOS Safari: Compartir > Añadir a pantalla de inicio. Vertical, manifest standalone e iconos existentes. PWA requiere HTTPS. La cámara pide permiso al teléfono. El usuario puede desplazarse verticalmente; no se requiere scroll horizontal. Navegadores y accesibilidad pueden permitir zoom aun cuando la app solicite bloquearlo.

## 5. Comprobación
Prueba búsqueda por nombre, TWM 082/167, SV2A JP 025/165, CEL EN 005/025, las cinco novedades, cámara/foto, tabla y carrito. No consideres una ausencia genuina de precios como un error. Reporta si hay una coincidencia exacta con precio oficial no recuperada; incluye nombre, código, edición y URL de la fuente, sin compartir credenciales.
