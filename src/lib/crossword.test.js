import test from 'node:test';
import assert from 'node:assert/strict';
import { crosswordNumbers, makeCrossword } from './crossword.js';

const WORDS = [
	'SOL',
	'LUNA',
	'MAR',
	'CIELO',
	'NUBE',
	'ESTRELLA',
	'VIENTO',
	'TIERRA',
	'FUEGO',
	'RIO',
	'MONTAÑA',
	'BOSQUE'
];

test('makeCrossword es determinista con la misma semilla', () => {
	const a = makeCrossword(WORDS, { size: 15, seed: 42 });
	const b = makeCrossword(WORDS, { size: 15, seed: 42 });
	assert.deepEqual(a.cells, b.cells);
	assert.deepEqual(a.placed, b.placed);
});

test('coloca las palabras en la cuadrícula y respeta sus límites', () => {
	const puzzle = makeCrossword(WORDS, { size: 15, seed: 1 });

	assert.equal(puzzle.placed.length, WORDS.length);
	assert.deepEqual(puzzle.unplaced, []);
	for (const { word, r, c, dr, dc } of puzzle.placed) {
		for (let i = 0; i < word.length; i++) {
			const row = r + dr * i;
			const col = c + dc * i;
			assert.equal(puzzle.cells[row][col], word[i], `${word} en ${row},${col}`);
			assert.ok(row >= 0 && row < puzzle.height);
			assert.ok(col >= 0 && col < puzzle.width);
		}
	}

	const starts = new Set(puzzle.placed.map(({ r, c }) => `${r},${c}`));
	const numbered = crosswordNumbers(puzzle)
		.flatMap((row, r) => row.map((number, c) => (number ? `${r},${c}` : null)))
		.filter(Boolean);
	assert.equal(numbered.length, starts.size);
	for (const cell of numbered) assert.ok(starts.has(cell));
});

test('las palabras que no caben se devuelven sin colocar', () => {
	const puzzle = makeCrossword(['EXTRAORDINARIO'], { size: 8, seed: 1 });
	assert.deepEqual(puzzle.unplaced, ['EXTRAORDINARIO']);
	assert.equal(puzzle.placed.length, 0);
	assert.equal(puzzle.width, 0);
	assert.equal(puzzle.height, 0);
});

test('crosswordNumbers numera las casillas de inicio en orden de lectura', () => {
	const puzzle = {
		width: 4,
		height: 3,
		cells: [
			['S', 'O', 'L', ''],
			['A', '', '', ''],
			['L', 'U', 'N', 'A']
		]
	};

	assert.deepEqual(crosswordNumbers(puzzle), [
		[1, 0, 0, 0],
		[0, 0, 0, 0],
		[2, 0, 0, 0]
	]);
});
