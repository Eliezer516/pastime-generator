export const MODES = [
	'sopa',
	'crucigrama',
	'sudoku',
	'killer',
	'kakuro',
	'calcudoku',
	'shikaku',
	'laberinto',
	'mathcross'
];

export const BOOKLET_TITLE = 'Puzles variados';

const NOUNS = {
	sopa: { singular: 'sopa', plural: 'sopas', title: 'Sopa de letras' },
	crucigrama: { singular: 'crucigrama', plural: 'crucigramas', title: 'Crucigrama' },
	sudoku: { singular: 'sudoku', plural: 'sudokus', title: 'Sudoku' },
	killer: { singular: 'killer sudoku', plural: 'killer sudokus', title: 'Killer Sudoku' },
	kakuro: { singular: 'kakuro', plural: 'kakuros', title: 'Kakuro' },
	calcudoku: { singular: 'calcudoku', plural: 'calcudokus', title: 'Calcudoku' },
	shikaku: { singular: 'shikaku', plural: 'shikakus', title: 'Shikaku' },
	laberinto: { singular: 'laberinto', plural: 'laberintos', title: 'Laberinto' },
	mathcross: {
		singular: 'crucigrama matemático',
		plural: 'crucigramas matemáticos',
		title: 'Crucigrama matemático'
	}
};

export function mm(value) {
	return Number.isInteger(value) ? value : Number(value.toFixed(1));
}

export function plural(count, singular, pluralWord) {
	return `${count} ${count === 1 ? singular : pluralWord}`;
}

export function puzzleNoun(mode) {
	return (NOUNS[mode] ?? NOUNS.sopa).singular;
}

export function puzzleNounPlural(mode) {
	return (NOUNS[mode] ?? NOUNS.sopa).plural;
}

export function sheetName(mode) {
	return (NOUNS[mode] ?? NOUNS.sopa).title;
}

export function defaultTitle(mode) {
	return sheetName(mode);
}

export function isModeDefaultTitle(value) {
	return MODES.some((mode) => defaultTitle(mode) === value);
}
