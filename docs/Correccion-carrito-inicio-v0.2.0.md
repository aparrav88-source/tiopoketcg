# Mantenimiento v0.2.0 Alpha: carrito general y volver al inicio

## Cambios autorizados
- Mostrar el botón Agregar en la fila Mercado general cuando la fuente, moneda, fecha y enlace son verificables y hay conversión CLP. Este cambio reemplaza el criterio anterior que excluía las referencias generales. El precio mantiene la etiqueta Mercado general, sin desglose por idioma; no se asigna un idioma ni un acabado no certificado.
- Agregar estas referencias a los totales, cantidades, persistencia y exportación CSV del carrito. Las referencias antiguas de idioma desconocido que no fueron verificadas aún se excluyen.
- El botón Volver al inicio reemplaza Volver a búsqueda. Limpia la consulta, resultados y ficha, vuelve al home, refresca las cinco novedades y lleva el scroll al principio. No borra localStorage ni el carrito.
- El prompt maestro incorpora ambos criterios.

## Validación
52 pruebas unitarias aprobadas y build TypeScript/Vite correcto. Prueba de Chromium en emulación móvil 390×844 con datos de TCGCSV capturados y catálogo consultado: se agregaron las tres promociones recientes desde Mercado general; se verificó la etiqueta, persistencia tras recarga y CSV (sin asignación de idioma). Búsqueda MEP EN 090, ficha y botón Volver al inicio: cinco novedades visibles y campo de búsqueda vacío. Sin desbordes en las tablas verificadas. La API TCGmatch real sigue pendiente de activación; el adaptador quedó preparado para sus referencias generales verificadas.

## Instalación
Descomprimir en una carpeta separada. En GitHub Desktop, Show in Explorer; copiar TODO el contenido de este ZIP a la raíz del repositorio clonado, reemplazando archivos coincidentes, sin borrar .git ni otros archivos. Commit con "Permitir mercado general en carrito y volver al inicio", Push origin. No hace falta editar el workflow. Esperar build/deploy en verde. Mantener mismo dominio y almacenamiento local. No se han publicado los cambios remotos.
