import { makeCrossword, crosswordNumbers } from './src/lib/crossword.js';
const words=['SOL','LUNA','MAR','CIELO','NUBE','ESTRELLA','VIENTO','TIERRA','FUEGO','RIO','MONTAÑA','BOSQUE'];
const p=makeCrossword(words,{size:15,seed:1});
const nums=crosswordNumbers(p);
console.log('placed', p.placed.map(x=>({w:x.word,r:x.r,c:x.c,dr:x.dr,dc:x.dc})));
console.log('numbers', nums.flatMap((row,r)=>row.map((n,c)=>n?`${n}@${r},${c}`:null).filter(Boolean)));
const starts=new Set(p.placed.map(x=>`${x.r},${x.c}`));
console.log('num starts not placement starts', nums.flatMap((row,r)=>row.map((n,c)=>n&&!starts.has(`${r},${c}`)?`${n}@${r},${c}`:null).filter(Boolean)));
