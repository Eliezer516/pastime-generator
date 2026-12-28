# Sopas de letras, crucigramas, sudokus, killer sudokus, kakuros, calcudokus, shikakus, laberintos y crucigramas matemáticos

Generador de sopas de letras, crucigramas, sudokus, killer sudokus, kakuros, calcudokus, shikakus, laberintos y crucigramas matemáticos para imprimir. Para las sopas y los crucigramas, escribe tus propias palabras o pídelas a una IA; para los sudokus y los killer sudokus, elige la dificultad; para los kakuros, los calcudokus y los shikakus, el tamaño (y la dificultad en los calcudokus); para los laberintos, el tamaño y la dificultad; y para los crucigramas matemáticos, la dificultad. Elige el papel (A3, A4, A5, A6, Carta, Media carta, 1/4 de carta vertical o Legal) e imprime el puzle con o sin su hoja de soluciones. También puedes crear hojas **variadas** con varios puzles por hoja en cualquier tamaño.

## Desarrollo

```sh
pnpm install
pnpm dev
pnpm test
pnpm build
```

## Uso

- En **Tipo de puzle** elige entre sopa de letras, crucigrama, sudoku, killer sudoku, kakuro, calcudoku, shikaku, laberinto o crucigrama matemático. El crucigrama usa solo las palabras, sin preguntas.
- El **Título** es opcional: si lo dejas vacío, las hojas se imprimen sin título. Los puzles no llevan numeración.
- El crucigrama se dibuja como una cuadrícula de casillas blancas, sin bloques negros. Las casillas donde empieza una palabra llevan un número, como en un crucigrama clásico.
- En los crucigramas puedes activar **Añadir una palabra como pista inicial**: la palabra más larga se imprime ya escrita para servir de punto de partida.
- Los sudokus se generan con [`sudoku-gen`](https://github.com/petewritescode/sudoku-gen) en dificultad principiante, fácil, media, difícil o experta. Cada puzle es una cuadrícula de 9 × 9 distinta y su solución completa.
- Los killer sudokus usan una cuadrícula de 9 × 9 con las casillas agrupadas en cajas que suman la cifra indicada, sin repetir número dentro de cada caja. Cada caja dibuja su propio borde discontinuo, así que dos cajas contiguas dejan ver dos trazos paralelos; la cuadrícula original del sudoku queda marcada en gris claro. Elige dificultad principiante, fácil, media o difícil; cada nivel destapa la misma cantidad de casillas que un sudoku normal (45, 40, 30 y 25) y cambia el tamaño de las cajas. Cada puzle se comprueba para que tenga una única solución.
- Los kakuros se generan con el algoritmo de [`44100hertz/kakuro`](https://github.com/44100hertz/kakuro): pistas de suma en filas y columnas, sin repetir del 1 al 9. Elige cualquier cuadrícula de 4 × 4 a 12 × 12; cada tablero es distinto y la solución rellena todas las casillas.
- Los calcudokus (KenKen) usan cuadrículas de 4 × 4 a 9 × 9. Cada fila y columna contiene los números del 1 al tamaño sin repetir, y cada caja muestra la operación y el resultado que deben alcanzar sus casillas. La dificultad cambia el tamaño de las cajas: principiante usa cajas de una o dos casillas y difícil llega a cinco. Cada puzle se comprueba para que tenga una única solución.
- Los shikakus (Rectangles) dividen la cuadrícula en rectángulos: cada pista indica el área del rectángulo que la contiene y entre todos cubren el tablero sin solaparse. Elige una cuadrícula de 6 × 6 a 12 × 12; cada puzle se comprueba para que tenga una única solución.
- Los laberintos se generan con [`maze-generation`](https://github.com/JRIngram/maze-gen) en cuadrículas de 8 × 8 a 20 × 20. La entrada está arriba a la izquierda y la salida abajo a la derecha; la hoja de soluciones dibuja el camino entre ambas. La dificultad (principiante, fácil, medio o difícil) abre más o menos callejones sin salida: principiante crea bucles y es más fácil orientarse, mientras que difícil deja un laberinto perfecto.
- Los crucigramas matemáticos entrelazan ecuaciones horizontales y verticales que comparten casillas numéricas. Cada ecuación ocupa cinco casillas (número, operador, número, igual y resultado) y usa sumas, restas, multiplicaciones y divisiones. Las casillas numéricas, las de los operadores y las del signo igual llevan todas borde. La dificultad cambia el rango de números y el número de ecuaciones: principiante (hasta 20, solo sumas y restas, 4 ecuaciones), fácil (hasta 50, con multiplicaciones, 6), medio (hasta 99, con divisiones, 8) y difícil (hasta 99, 11). Cada puzle se genera al momento y se comprueba para que las casillas ocultas tengan una única solución.
- Las palabras se separan por líneas, comas o espacios. Se normalizan a mayúsculas y se conserva la Ñ.
- En las sopas de letras, la cuadrícula se ajusta sola al número de palabras. También puedes fijarla con los tamaños rápidos (8, 10, 12, 15, 18, 20, 24) o escribir uno propio entre 8 y 24. En **Variado** el ajuste se llama **Cuadrícula de sopas** y se aplica a las sopas de la secuencia.
- En los crucigramas no hay tamaños de cuadrícula: la disposición se calcula automáticamente según las palabras de cada hoja.
- En **Hojas** eliges cuántas páginas se generan y en **Puzles por hoja** cuántos se colocan en cada una (1, 2 o 4, en una cuadrícula automática). La cantidad total de puzles es la multiplicación de ambos valores.
- En **Margen de cada puzle** ajustas con un deslizador o escribiendo el valor en milímetros (de 0 a 40 mm; 10 mm por defecto) el espacio en blanco que rodea a cada puzle. También separa los puzles entre sí; en papeles pequeños se reduce lo necesario para que quepan. Se aplica a la vista previa y a la impresión.
- Con **4 puzles por hoja** aparecen dos opciones de corte: **Línea horizontal** y **Línea vertical**. Funcionan en todos los tamaños de papel y añaden una línea discontinua por el centro de la hoja (en la vista previa y al imprimir) para recortarla en dos mitades, superior e inferior o izquierda y derecha.
- En **Tipo de puzle** puedes elegir **Variado** para crear hojas con puzles de varios tipos. Después elige el **Primer puzle**; los tipos se alternan en orden (sopa, crucigrama, sudoku, killer sudoku, kakuro, calcudoku, shikaku, laberinto y crucigrama matemático) y las soluciones se añaden al final. Admiten cualquier tamaño de papel.
- Las hojas variadas también admiten **Puzles por hoja** (1, 2 o 4) y las **guías para recortar** cuando hay cuatro; la cantidad de puzles es el número de hojas multiplicado por los puzles de cada hoja.
- En las hojas variadas, las palabras se reparten solo entre los puzles de sopas y crucigramas. Cada uno usa las palabras indicadas en **Palabras por puzle de palabras** (entre 4 y 30).
- En sopas y crucigramas, las palabras se reparten entre todos los puzles sin repetir ninguna: cada puzle usa un subconjunto distinto de las palabras indicadas por puzle, con un máximo de 360 en total.
- En sudokus, killer sudokus, kakuros, calcudokus, shikakus, laberintos y crucigramas matemáticos, cada puzle se genera al momento y es distinto; no se usan palabras.
- **Imprimir** abre el diálogo del navegador. Elige «Guardar como PDF» para obtener el archivo. El contenido se centra en la hoja impresa.
- La **vista previa** muestra una página cada vez. Cambia de página con las flechas, las miniaturas, el teclado o deslizando; pulsa sobre la página para verla a pantalla completa con las miniaturas debajo.

## IA

El panel «Crear palabras con IA» está en la pestaña **Palabras con IA** y funciona con cualquier API compatible con OpenAI (`/chat/completions`). Incluye ajustes para OpenAI, Google Gemini, OpenRouter, Groq, DeepSeek y Ollama, además de una URL y un modelo personalizados.

Gemini se usa a través de su endpoint compatible con OpenAI (`https://generativelanguage.googleapis.com/v1beta/openai`) con una clave de Google AI Studio.

Indica en **Configuración**, dentro de **Palabras**, cuántas palabras quieres por sopa, crucigrama o puzle de palabras (entre 4 y 30). El cambio se aplica al momento en la vista previa. Al crear las palabras con IA, la petición pide automáticamente las necesarias para todos los puzles (por ejemplo, 12 por puzle × 3 puzles = 36 palabras). Así cada puzle recibe palabras distintas.

La petición se hace directamente desde el navegador al proveedor. La API key se guarda solo en `sessionStorage`: desaparece al cerrar la pestaña. Si un proveedor bloquea CORS, usa otro o un proxy propio.
