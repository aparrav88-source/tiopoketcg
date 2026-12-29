# tiopoketcg v0.2.0 Alpha — Escáner automático

## Cambios
- Inicio y búsqueda disponen de dos acciones independientes: Escanear carta y Subir foto.
- Escanear carta solicita permiso e inicia la cámara trasera cuando está disponible, con detección automática sobre fotogramas estables. No requiere botones Abrir cámara, Capturar o Buscar.
- Subir foto abre directamente el selector e inicia el análisis de la imagen seleccionada.
- El OCR comienza con la imagen completa y revisa zonas superpuestas superiores, centrales e inferiores de ambos lados. Se confirma el número con más de una lectura y se considera el código impreso donde esté disponible. No hay rectángulo obligatorio para alinear la carta.
- Ante un número confirmado, la búsqueda se inicia sola. La ficha se abre automáticamente únicamente cuando hay alta confianza y una coincidencia única; si no, se muestran resultados o se permite corregir manualmente.
- Se detienen la cámara y el trabajador OCR al terminar, navegar o cerrar. Las imágenes se analizan localmente, sin usar créditos de TCGmatch para OCR.
- No cambia el catálogo, las fuentes de precios, el carrito ni la configuración de publicación.

## Instalación
1. Descomprime el ZIP. Copia sus archivos y carpetas dentro de la raíz del repositorio local tiopoketcg (donde está package.json); acepta reemplazar los archivos coincidentes. No borres los demás.
2. Abre GitHub Desktop, selecciona tiopoketcg y revisa los cambios.
3. Escribe el resumen `Escáner automático v0.2.0` y pulsa Commit to main.
4. Pulsa Push origin. Espera la compilación y la publicación verde en Actions.
5. Abre la aplicación publicada. Si sigue mostrando la interfaz anterior, ciérrala y vuelve a abrirla después de que termine el despliegue. Si es necesario, actualiza la página en el navegador.

## Pruebas en el teléfono
- Desde Inicio, pulsa Escanear carta, concede el permiso de cámara si aparece y muestra la carta completa. Evita reflejos y mantenla quieta durante la lectura. No pulses ningún otro botón.
- Desde Inicio, pulsa Subir foto y elige una imagen completa. Debe comenzar el análisis automáticamente.
- Comprueba una carta antigua, una moderna y una japonesa. Si hay varias ediciones con número coincidente, selecciona la ficha correcta, no una coincidencia asumida.
- Cierra el escáner y comprueba que la cámara se desactive.

## Validación técnica
- `npm test`: 57 pruebas aprobadas, incluidas cinco nuevas de análisis multizona, códigos y numeración corroborada, conflictos y confianza.
- `npm run build`: compilación TypeScript y Vite aprobada.
- Prueba móvil en Chromium 390 × 844 con OCR local: fotografía real de referencia (064/128), seleccionada a través del nuevo botón; búsqueda automática sin pulsar Buscar.
- Prueba adicional de cámara virtual Chromium 390 × 844, con la misma fotografía como vídeo vertical 1170 × 1634: la cámara se abrió al primer toque, detectó 064/128 sin capturar y liberó todas las pistas al iniciar la búsqueda.
- Test reproducible: `node tests/automatic-scanner-browser.mjs` después del build, con Chromium de Playwright instalado. Para probar la cámara virtual, define `CAMERA_Y4M` con una grabación compatible Y4M de la foto de referencia; puedes generar una con ffmpeg. Usa `CHROMIUM_PATH` si el ejecutable está fuera de la instalación predeterminada.

## Límites
La lectura depende de la iluminación, el enfoque, la resolución, la calidad de la imagen y los permisos del navegador. El OCR de esta versión busca números y códigos alfanuméricos; no certifica símbolos, sellos históricos o rareza por visión artificial. Una detección ambigua no debe asignar una ficha equivocada. La validación física con iPhone y Android queda pendiente; los resultados de Chromium no certifican todos los equipos.
