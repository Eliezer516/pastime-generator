import { makeCrossword, crosswordNumbers } from './src/lib/crossword.js';
import { autoSize, splitWords } from './src/lib/wordsearch.js';
const words=['SOL','LUNA','MAR','CIELO','NUBE','ESTRELLA','VIENTO','TIERRA','FUEGO','RIO','MONTAÑA','BOSQUE','FLOR','ARBOL','PIEDRA','NIEVE','LLUVIA','TRUENO'];
const buckets=splitWords(words,3);
const size=Math.max(...buckets.map(b=>autoSize(b)));
console.log('size',size);
for (const b of buckets) {
 const p=makeCrossword(b,{size,seed:1});
 console.log({bucket:b, placed:p.placed.length, unplaced:p.unplaced, dim:[p.width,p.height], nums:crosswordNumbers(p).flat().filter(Boolean).length});
}
