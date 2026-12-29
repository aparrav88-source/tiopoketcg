# Mantenimiento tiopoketcg v0.2.0 Alpha — correspondencia de títulos TCGplayer

Continuamos sobre la versión publicada, sin modificar su arquitectura, versión visible ni configuración de GitHub Pages. Reemplazar las carpetas `src`, `tests` y `docs` de este parche dentro del repositorio clonado. Conservar todas las demás carpetas y `.git`. En GitHub Desktop, revisar cambios, Commit con "Corregir correspondencia de precios TCGplayer" y Push origin. Esperar build/deploy en verde.

## Causa general
TCGplayer puede incluir un sufijo de número de colección en el nombre comercial (por ejemplo, Mega Darkrai ex - 090). CardCorpus conserva el nombre sin sufijo. Aunque la correspondencia por producto 710756, colección MEP y número 090 era correcta, la igualdad estricta de nombre rechazaba el registro del catálogo TCGCSV. CardCorpus tampoco tenía la cotización TCGplayer enlazada a la copia concreta. Este parche valida de forma general el nombre con un sufijo de número que coincide con el número impreso. No elimina descriptores de ediciones, estampados ni acabados. Verifica producto exacto, número, código de set, acabado y unicidad. No se codifican IDs particulares en el algoritmo.

## Valores verificados del 28 de diciembre de 2026
Fuente: https://tcgcsv.com/tcgplayer/3/24451/prices y /products; correspondencia CardCorpus https://pokemon.cardcorpus.com/v1/marketplaces/english/me-black-star-promos.json; registro 710756 confirmado también en el JSON publicado de la aplicación. Las cifras son datos del momento de consulta, no precios fijos.

| Carta | Producto | Mínimo USD | Mercado USD | Máximo USD |
|---|---:|---:|---:|---:|
| Mega Zeraora ex 089 | 710754 | 0.75 | 1.43 | 6.75 |
| Mega Darkrai ex 090 | 710756 | 0.63 | 0.96 | 7.00 |
| Mega Dragonite ex 091 | 710757 | 1.70 | 2.92 | 9.22 |

El respaldo TCGCSV no certifica precios por idioma, por lo que los valores se muestran en una fila Mercado general de la misma tabla, con vínculo y fecha (no se suman al carrito). La API TCGmatch sigue pendiente de activar; si no tiene desglose por idioma, tampoco se atribuirá su precio general a un idioma.

## Pruebas
50 pruebas unitarias aprobadas, incluida la regresión de los tres productos reales y seis escenarios de rechazo de coincidencias incorrectas. TypeScript/Vite compila correctamente. La prueba de navegador reproduce las respuestas reales capturadas para las tres cartas, y valida referencia, fuente, idioma no inferido, ausencia de botón de carrito en referencia general y sin desbordamiento a 390×844. No se han publicado los cambios.
