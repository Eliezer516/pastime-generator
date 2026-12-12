export const MAX_WORDS = 360;
export const WORDS_PER_SHEET = 30;
const MAX_WORD_LENGTH = 20;
const MIN_SIZE = 8;
const MAX_SIZE = 24;

// Spanish letter frequency order, also used to fill the empty cells.
const ALPHABET = 'EAOSRNIDLCTUMPBGVYQHFZJÑXKW';

const DIRECTIONS = {
	facil: [
		[0, 1],
		[1, 0]
	],
	normal: [
		[0, 1],
		[1, 0],
		[1, 1],
		[1, -1]
	],
	dificil: [
		[0, 1],
		[1, 0],
		[1, 1],
		[1, -1],
		[0, -1],
		[-1, 0],
		[-1, -1],
		[-1, 1]
	]
};

export function cleanWords(input) {
	const words = [];
	const seen = new Set();

	for (const raw of String(input ?? '').split(/[\s,;]+/)) {
		const word = raw
			.toUpperCase()
			.replace(/Ñ/g, '\u0001')
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.replace(/\u0001/g, 'Ñ')
			.replace(/[^A-ZÑ]/g, '');

		if (word.length < 2 || word.length > MAX_WORD_LENGTH || seen.has(word)) continue;
		seen.add(word);
		words.push(word);
		if (words.length === MAX_WORDS) break;
	}

	return words;
}

export function splitWords(words, groups) {
	const count = Math.min(MAX_WORDS, Math.max(1, Math.round(Number(groups) || 1)));
	const buckets = Array.from({ length: count }, () => []);
	words.forEach((word, index) => buckets[index % count].push(word));
	return buckets;
}

// Cuántas palabras caben en cada puzle de palabras (4 a 30).
export function clampWordsPerPuzzle(value) {
	return Math.min(WORDS_PER_SHEET, Math.max(4, Math.round(Number(value) || 12)));
}

export function autoSize(words) {
	const longest = words.reduce((max, word) => Math.max(max, word.length), 0);
	const letters = words.reduce((total, word) => total + word.length, 0);
	const density = Math.ceil(Math.sqrt(letters / 0.28));
	return Math.min(MAX_SIZE, Math.max(MIN_SIZE, longest + 1, density));
}

export function random(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function makePuzzle(words, { size = 15, difficulty = 'normal', seed = 1 } = {}) {
	size = Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(size)));
	const grid = Array.from({ length: size }, () => Array(size).fill(''));
	const directions = DIRECTIONS[difficulty] ?? DIRECTIONS.normal;
	const rand = random(seed);
	const placed = [];
	const unplaced = [];

	for (const word of [...words].sort((a, b) => b.length - a.length)) {
		if (word.length > size) {
			unplaced.push(word);
			continue;
		}

		const options = [];
		for (let r = 0; r < size; r++) {
			for (let c = 0; c < size; c++) {
				for (const [dr, dc] of directions) {
					const endR = r + dr * (word.length - 1);
					const endC = c + dc * (word.length - 1);
					if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

					let overlap = 0;
					let fits = true;
					for (let i = 0; i < word.length; i++) {
						const cell = grid[r + dr * i][c + dc * i];
						if (cell && cell !== word[i]) {
							fits = false;
							break;
						}
						if (cell) overlap++;
					}
					if (fits) options.push({ r, c, dr, dc, overlap });
				}
			}
		}

		if (!options.length) {
			unplaced.push(word);
			continue;
		}

		const best = Math.max(...options.map((option) => option.overlap));
		const choices = options.filter((option) => option.overlap === best);
		const pick = choices[Math.floor(rand() * choices.length)];

		placed.push({ word, ...pick });
		for (let i = 0; i < word.length; i++) {
			grid[pick.r + pick.dr * i][pick.c + pick.dc * i] = word[i];
		}
	}

	for (const row of grid) {
		for (let c = 0; c < size; c++) {
			if (!row[c]) row[c] = ALPHABET[Math.floor(rand() * ALPHABET.length)];
		}
	}

	return { size, grid, placed, unplaced };
}

export function answerCells(puzzle) {
	const cells = new Set();
	for (const { r, c, dr, dc, word } of puzzle.placed) {
		for (let i = 0; i < word.length; i++) cells.add(`${r + dr * i},${c + dc * i}`);
	}
	return cells;
}
