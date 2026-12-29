# tiopoketcg v0.2.0 Alpha — Mejora de detección automática

## Problema
La fotografía seleccionada podía ser más nítida que el fotograma del vídeo. La implementación anterior esperaba estabilidad y generalmente procesaba siete zonas, incluso cuando ya se había leído y corroborado el número.

## Ajuste
- La cámara se abre directamente desde Escanear carta. Solicita alta resolución y los modos continuos de enfoque, exposición y balance de blancos sólo si el dispositivo los reporta. No se exige mantener la cámara totalmente inmóvil.
- Se prepara el OCR mientras se enfoca. Se selecciona el fotograma con mayor nitidez relativa entre cuatro muestras. Si el navegador permite una captura fija automática mediante ImageCapture, se intenta una sola fotografía y, ante falta de compatibilidad, se utiliza el vídeo. Los intentos posteriores toman nuevas muestras.
- El OCR lee primero la imagen completa. Si localiza el número, vuelve a leer la línea o palabra detectada con mayor escala y contraste. Si no se confirma, continúa por zonas superpuestas, incluyendo zonas superiores, centrales e inferiores de ambos lados. Se termina al corroborar una lectura inequívoca.
- Se inicia la búsqueda automáticamente con al menos dos lecturas del número. Si falta información de edición, la aplicación muestra los resultados posibles, sin asignar una impresión o precio a ciegas.
- Tomar foto es un respaldo opcional dentro del escáner. Detiene el vídeo, abre la captura nativa cuando el navegador y dispositivo lo permiten y analiza la foto seleccionada inmediatamente. No requiere salir, guardarla manualmente ni subirla desde el inicio. Si el usuario cancela, puede reanudar el escáner.
- Subir foto sigue disponible en Inicio y Buscar; se conserva el flujo de análisis de fotografía. No se modifica el catálogo, precios, fuentes, carrito, claves API ni configuración GitHub.

## Pruebas
- `npm test`: 65 pruebas aprobadas, incluidas ocho nuevas sobre nitidez relativa, controles de cámara, lectura adaptativa, confirmación, ambigüedad, cancelación y conservación del flujo fotográfico.
- `npm run build`: TypeScript y Vite aprobados.
- OCR real de Tesseract local, con las fotos de referencia aportadas y una variante de menor resolución, desenfoque leve y fondo añadido, generada para la prueba. Mewtwo 064/128: flujo previo de siete lecturas, flujo optimizado de tres lecturas en la imagen original y cuatro en la variante degradada. Ambas detectadas correctamente. Alakazam 082/167 también detectada, en dos lecturas tanto en la imagen original como en la variante degradada.
- Reproducir: `node --experimental-strip-types tests/adaptive-camera-ocr.mjs` (Node y Python con Pillow). Para Alakazam: `TEST_PHOTO=public/images/alakazam-test.jpeg TEST_NUMBER=82/167 TEST_CAMERA_ONLY=1 node --experimental-strip-types tests/adaptive-camera-ocr.mjs`.
- El ensayo usa OCR real y el mismo plan adaptativo que la interfaz, con preprocesamiento equivalente en Pillow; no mide la latencia de una cámara móvil. El test de navegador se amplió para comprobar el respaldo de captura nativa, pero no se ejecutó en esta actualización por no estar disponible el binario local de Chromium. La cámara física, permisos y compatibilidad de la captura fija quedan pendientes de verificación en iPhone/Android.

## Publicación
1. Descomprime el ZIP. Copia sus carpetas y archivos a la raíz de tu repositorio local tiopoketcg; acepta reemplazos, no borres archivos restantes.
2. En GitHub Desktop, registra el commit con resumen `Mejora detección y nitidez OCR v0.2.0`.
3. Pulsa Push origin y espera ambos trabajos en verde en Actions.
4. Abre la aplicación en tu teléfono después del despliegue. Prueba Escanear carta con una carta completa; si sigue apareciendo el mensaje anterior, cierra y abre de nuevo la aplicación para actualizar la PWA.

## Verificación en el teléfono
Prueba un par de cartas conocidas con iluminación pareja y sin reflejos, ocupando la mayor parte del vídeo. No hace falta encuadrar un recuadro inferior. Comprueba Escanear carta, Tomar foto y Subir foto, y que se cierre la cámara al terminar. Si la lectura sigue tardando, registrar modelo de teléfono, navegador y carta fotografiada facilitará la depuración de enfoque y resolución real.
