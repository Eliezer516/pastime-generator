import test from 'node:test';
import assert from 'node:assert/strict';
import { answerCells, autoSize, clampWordsPerPuzzle, cleanWords, makePuzzle, splitWords } from './wordsearch.js';

test('cleanWords normaliza tildes, conserva la Ñ y deduplica', () => {
	assert.deepEqual(cleanWords('avión, AVION\nniño; río  sol'), ['AVION', 'NIÑO', 'RIO', 'SOL']);
	assert.deepEqual(cleanWords('a 123 !'), []);
});

test('autoSize crece con la palabra más larga y con el número de letras', () => {
	assert.ok(autoSize(['SOL', 'MAR']) >= 8);
	assert.ok(autoSize(['CONSTITUCIONALIDAD']) >= 19);
	assert.ok(autoSize(Array.from({ length: 30 }, () => 'PALABRA')) <= 24);
});

test('clampWordsPerPuzzle limita la cantidad por puzle entre 4 y 30', () => {
	assert.equal(clampWordsPerPuzzle(12), 12);
	assert.equal(clampWordsPerPuzzle('10'), 10);
	assert.equal(clampWordsPerPuzzle(2), 4);
	assert.equal(clampWordsPerPuzzle(45), 30);
	assert.equal(clampWordsPerPuzzle(''), 12);
});

test('splitWords reparte todas las palabras sin repetir y equilibra las hojas', () => {
	const words = ['SOL', 'LUNA', 'MAR', 'CIELO', 'NUBE', 'ESTRELLA', 'VIENTO'];
	const buckets = splitWords(words, 3);

	assert.deepEqual(buckets.flat().sort(), [...words].sort());
	assert.equal(new Set(buckets.flat()).size, words.length);
	assert.deepEqual(buckets.map((bucket) => bucket.length), [3, 2, 2]);
	assert.deepEqual(splitWords(['SOL', 'MAR'], 3).map((bucket) => bucket.length), [1, 1, 0]);
	assert.deepEqual(splitWords(['SOL'], 1), [['SOL']]);
});

test('determinista con la misma semilla', () => {
	const words = ['SOL', 'LUNA', 'MAR', 'CIELO'];
	const a = makePuzzle(words, { size: 12, seed: 42 });
	const b = makePuzzle(words, { size: 12, seed: 42 });
	assert.deepEqual(a.grid, b.grid);
	assert.deepEqual(a.placed, b.placed);
});

test('cada palabra colocada aparece en la cuadrícula en su dirección', () => {
	const words = ['SOL', 'LUNA', 'MAR', 'CIELO', 'MONTAÑA', 'ESTRELLA'];
	const puzzle = makePuzzle(words, { size: 16, difficulty: 'dificil', seed: 7 });

	for (const { word, r, c, dr, dc } of puzzle.placed) {
		for (let i = 0; i < word.length; i++) {
			assert.equal(puzzle.grid[r + dr * i][c + dc * i], word[i], `${word} en ${r},${c}`);
			assert.ok(r + dr * i >= 0 && r + dr * i < puzzle.size);
			assert.ok(c + dc * i >= 0 && c + dc * i < puzzle.size);
		}
	}
	assert.ok(puzzle.placed.length >= words.length - puzzle.unplaced.length);
});

test('una palabra más larga que la cuadrícula queda sin colocar', () => {
	const puzzle = makePuzzle(['EXTRAORDINARIO'], { size: 8, seed: 1 });
	assert.deepEqual(puzzle.unplaced, ['EXTRAORDINARIO']);
	assert.equal(puzzle.placed.length, 0);
});

test('las celdas de solución cubren todas las palabras colocadas', () => {
	const puzzle = makePuzzle(['SOL', 'LUNA', 'MAR'], { size: 12, seed: 3 });
	const cells = answerCells(puzzle);
	for (const { word, r, c, dr, dc } of puzzle.placed) {
		for (let i = 0; i < word.length; i++) {
			assert.ok(cells.has(`${r + dr * i},${c + dc * i}`));
		}
	}
});
