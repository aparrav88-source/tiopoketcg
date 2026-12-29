# tiopoketcg v0.2.0 Alpha — Novedades y mercado japonés

## Novedades
- El workflow de GitHub Pages está programado para las 21:25 UTC de todos los días (18:25 en Chile continental durante el horario de verano, 17:25 en horario estándar) y al publicar cambios en main. GitHub puede retrasar la ejecución.
- La sección muestra las últimas cinco altas detectadas y, si faltan, los lanzamientos recientes registrados. Las cartas pueden mantenerse varios días si el catálogo no incorpora otras. Se agrega la fecha y hora de la última actualización de ese feed en hora de Chile. No es la fecha de lanzamiento de cada carta ni certifica que todas tengan precio.
- En la estrategia actual de novedades de CardCorpus se utilizan catálogos inglés y japonés para reducir duplicaciones por traducción.

## Precios japoneses: problema de raíz
- El catálogo CardCorpus de v0.2.0 consultaba sus propios precios y omitía el respaldo de Pokémon Japan (categoría 85 de TCGplayer vía TCGCSV). La ruta anterior de TCGdex sí lo consultaba.
- El sincronizador de Japón dependía exclusivamente de la lista de sets TCGdex, que en la captura local no incluía M7 Aura Seeker. La colección sí está en CardCorpus y en el listado de grupos de TCGCSV.
- Se consulta el respaldo diario japonés desde todas las fichas CardCorpus, incluso cuando no responden las APIs externas. Se conserva la prioridad de TCGmatch para referencias por idioma válidas.
- Se amplía la sincronización combinando los códigos y denominadores únicos de CardCorpus y TCGdex; se excluyen conflictos. Actualizar CardCorpus primero, y luego el catálogo de precios de Japón. No se modifica el carrito, OCR, ni los créditos de TCGmatch.
- Para cada precio se exige identidad de set, número impreso, nombre y acabado (y SKU cuando esté vinculado). Las variantes Poké Ball y Master Ball quedan separadas.
- Las referencias conservan fecha, fuente TCGplayer vía TCGCSV, enlace a producto y conversión CLP. Cuando falten datos verificables se mantiene el estado sin precio.

## Validación efectuada
- 71 pruebas automatizadas aprobadas; TypeScript y Vite aprobados.
- La prueba utiliza el índice real CardCorpus y respaldos reales TCGCSV capturados el 25-12-2026 para Pikachu SV2a 025/165 (tres acabados distintos) y M6a 046/103; restaura su valor exacto, conserva fecha y enlace y rechaza coincidencias incorrectas.
- Contra el catálogo de grupos TCGCSV capturado anteriormente, el cruce de códigos y denominadores pasa de 123 a 221 colecciones elegibles (101 nuevas y tres conflictos excluidos; se conservan sus respaldos históricos). Elegibilidad no equivale a cobertura de precios.
- M7 001/078 Bellsprout y M7 002/078 Weepinbell: identificación confirmada por el índice CardCorpus y grupo TCGCSV 24956; corredor automático probado mediante valores simulados que no se publican. No se obtuvo el JSON real actual de productos y precios en este entorno: las solicitudes a TCGCSV fueron rechazadas (HTTP 401). No se han inventado ni incluido valores de estas dos cartas. El workflow deberá obtenerlos en su próxima ejecución, y sólo mostrarlos si coinciden con la impresión. Verificar tras publicar y revisar el registro de “Sincronizar precios TCGplayer Japón” en Actions.

## Publicación
1. Extraer el ZIP y copiar sus carpetas y archivos a la raíz del repositorio local tiopoketcg, respetando estructura y aceptando reemplazos. Contiene también la carpeta oculta .github: es necesario copiarla.
2. En GitHub Desktop, registrar el commit “Sincronización Japón y novedades v0.2.0”.
3. Push origin. Esperar las tareas build y deploy en verde. La sincronización japonesa puede tardar más en el primer despliegue.
4. Abrir Inicio y revisar “Última actualización del catálogo”. Abrir ambas cartas M7 y comprobar la fila Japonés, el enlace y la fecha. Si persisten sin valor, revisar el log de sincronización antes de asignar datos manuales.
