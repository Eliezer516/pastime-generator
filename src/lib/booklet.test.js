import assert from 'node:assert/strict';
import test from 'node:test';
import { bookletKinds, isWordMode, wordPages } from './booklet.js';

test('el modo variado alterna los nueve tipos y empieza por el elegido', () => {
	assert.deepEqual(bookletKinds('sopa', 9), [
		'sopa',
		'crucigrama',
		'sudoku',
		'killer',
		'kakuro',
		'calcudoku',
		'shikaku',
		'laberinto',
		'mathcross'
	]);
	assert.deepEqual(bookletKinds('sopa', 6), [
		'sopa',
		'crucigrama',
		'sudoku',
		'killer',
		'kakuro',
		'calcudoku'
	]);
	assert.deepEqual(bookletKinds('sudoku', 6), [
		'sudoku',
		'killer',
		'kakuro',
		'calcudoku',
		'shikaku',
		'laberinto'
	]);
	assert.deepEqual(bookletKinds('sopa', 10), [
		'sopa',
		'crucigrama',
		'sudoku',
		'killer',
		'kakuro',
		'calcudoku',
		'shikaku',
		'laberinto',
		'mathcross',
		'sopa'
	]);
});

test('el modo variado no tiene un máximo fijo de páginas', () => {
	assert.equal(bookletKinds('sopa', 0).length, 1);
	assert.equal(bookletKinds('sopa', 40).length, 40);
	assert.equal(bookletKinds('sopa', 500).length, 500);
	assert.equal(bookletKinds('sopa', '8').length, 8);
	assert.equal(bookletKinds('sopa', Infinity).length, 1);
});

test('cuenta solo las páginas que necesitan palabras', () => {
	const kinds = bookletKinds('sopa', 8);
	assert.equal(wordPages(kinds), 2);
	assert.equal(wordPages(bookletKinds('sopa', 6)), 2);
	assert.equal(wordPages(bookletKinds('sudoku', 2)), 0);
	assert.equal(isWordMode('crucigrama'), true);
	assert.equal(isWordMode('killer'), false);
	assert.equal(isWordMode('kakuro'), false);
	assert.equal(isWordMode('calcudoku'), false);
	assert.equal(isWordMode('shikaku'), false);
	assert.equal(isWordMode('laberinto'), false);
	assert.equal(isWordMode('mathcross'), false);
});
