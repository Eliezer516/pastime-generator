import { makeCrossword, crosswordNumbers } from './src/lib/crossword.js';
const words=['SOL','LUNA','MAR','CIELO','NUBE','ESTRELLA','VIENTO','TIERRA','FUEGO','RIO','MONTAÑA','BOSQUE'];
for (const seed of [1,3,42,7]) {
  const p=makeCrossword(words,{size:15,seed});
  const nums=crosswordNumbers(p);
  const numCount=nums.flat().filter(Boolean).length;
  console.log(seed, {placed:p.placed.length, unplaced:p.unplaced, dim:[p.width,p.height], numCount});
}
const p=makeCrossword(words,{size:15,seed:1});
const nums=crosswordNumbers(p);
const starts=new Set(p.placed.map(x=>`${x.r},${x.c}`));
console.log('num starts not placement starts', nums.flatMap((row,r)=>row.map((n,c)=>n&&!starts.has(`${r},${c}`)?`${n}@${r},${c}`:null).filter(Boolean)));
console.log('number', nums.flatMap((row,r)=>row.map((n,c)=>n?`${n}@${r},${c}`:null).filter(Boolean)));
console.log('placed', p.placed.map(x=>({w:x.word,r:x.r,c:x.c,dr:x.dr,dc:x.dc})));
