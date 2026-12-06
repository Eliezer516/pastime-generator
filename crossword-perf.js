import { makeCrossword, crosswordNumbers } from './src/lib/crossword.js';
const sets = [
  ['SOL','LUNA','MAR','CIELO','NUBE','ESTRELLA'],
  ['SOL','LUNA','MAR','CIELO','NUBE','ESTRELLA','VIENTO','TIERRA','FUEGO','RIO','MONTAÑA','BOSQUE','FLOR','ARBOL','PIEDRA','NIEVE','LLUVIA','TRUENO'],
  Array.from({length:30},(_,i)=>'PALABRA'+String.fromCharCode(65+(i%26)))
];
for (const words of sets) {
  const p=makeCrossword(words,{size:24,seed:1});
  const nums=crosswordNumbers(p);
  console.log({words:words.length, placed:p.placed.length, unplaced:p.unplaced.length, dim:[p.width,p.height], nums:nums.flat().filter(Boolean).length});
}
