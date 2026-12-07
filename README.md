# Sopas de letras, crucigramas y sudokus

Generador de sopas de letras, crucigramas y sudokus para imprimir. Para las sopas y los crucigramas, escribe tus propias palabras o pídelas a una IA; para los sudokus, elige la dificultad. Elige el papel (A3, A4, A5, A6, Carta, Media carta, 1/4 de carta o Legal) e imprime el puzle con o sin su hoja de soluciones.

## Desarrollo

```sh
pnpm install
pnpm dev
pnpm test
pnpm build
```

## Uso

- En **Tipo de puzle** elige entre sopa de letras, crucigrama o sudoku. El crucigrama usa solo las palabras, sin preguntas.
- El crucigrama se dibuja como una cuadrícula de casillas blancas, sin bloques negros. Las casillas donde empieza una palabra llevan un número, como en un crucigrama clásico.
- En los crucigramas puedes activar **Añadir una palabra como pista inicial**: la palabra más larga se imprime ya escrita para servir de punto de partida.
- Los sudokus se generan con [`sudoku-gen`](https://github.com/petewritescode/sudoku-gen) en dificultad principiante, fácil, media, difícil o experta. Cada hoja lleva una cuadrícula de 9 × 9 distinta y su solución completa.
- Las palabras se separan por líneas, comas o espacios. Se normalizan a mayúsculas y se conserva la Ñ.
- En las sopas de letras, la cuadrícula se ajusta sola al número de palabras. También puedes fijarla con los tamaños rápidos (8, 10, 12, 15, 18, 20, 24) o escribir uno propio entre 8 y 24.
- En los crucigramas no hay tamaños de cuadrícula: la disposición se calcula automáticamente según las palabras de cada hoja.
- En sopas y crucigramas, la cantidad reparte las palabras entre las hojas sin repetir ninguna: cada hoja usa un subconjunto distinto. Cada hoja admite hasta 30 palabras, con un máximo de 360 en total.
- En sudokus, la cantidad genera esa misma cifra de cuadrículas distintas; no se usan palabras.
- **Imprimir** abre el diálogo del navegador. Elige «Guardar como PDF» para obtener el archivo. El contenido se centra en la hoja impresa.

## IA

El panel «Crear palabras con IA» funciona con cualquier API compatible con OpenAI (`/chat/completions`). Incluye ajustes para OpenAI, Google Gemini, OpenRouter, Groq, DeepSeek y Ollama, además de una URL y un modelo personalizados.

Gemini se usa a través de su endpoint compatible con OpenAI (`https://generativelanguage.googleapis.com/v1beta/openai`) con una clave de Google AI Studio.

Indica cuántas palabras quieres **por sopa o crucigrama**: la petición pide automáticamente las necesarias para todas las hojas (por ejemplo, 12 por hoja × 3 hojas = 36 palabras). Así cada hoja recibe palabras distintas.

La petición se hace directamente desde el navegador al proveedor. La API key se guarda solo en `sessionStorage`: desaparece al cerrar la pestaña. Si un proveedor bloquea CORS, usa otro o un proxy propio.
