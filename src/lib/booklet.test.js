import assert from 'node:assert/strict';
import test from 'node:test';
import { bookletKinds, isWordMode, wordPages } from './booklet.js';

test('el folleto alterna los cinco tipos y empieza por el elegido', () => {
	assert.deepEqual(bookletKinds('sopa', 5), [
		'sopa',
		'crucigrama',
		'sudoku',
		'kakuro',
		'laberinto'
	]);
	assert.deepEqual(bookletKinds('sudoku', 5), [
		'sudoku',
		'kakuro',
		'laberinto',
		'sopa',
		'crucigrama'
	]);
	assert.deepEqual(bookletKinds('sopa', 7), [
		'sopa',
		'crucigrama',
		'sudoku',
		'kakuro',
		'laberinto',
		'sopa',
		'crucigrama'
	]);
});

test('el folleto no tiene un máximo fijo de páginas', () => {
	assert.equal(bookletKinds('sopa', 0).length, 1);
	assert.equal(bookletKinds('sopa', 40).length, 40);
	assert.equal(bookletKinds('sopa', 500).length, 500);
	assert.equal(bookletKinds('sopa', '8').length, 8);
	assert.equal(bookletKinds('sopa', Infinity).length, 1);
});

test('cuenta solo las páginas que necesitan palabras', () => {
	const kinds = bookletKinds('sopa', 7);
	assert.equal(wordPages(kinds), 4);
	assert.equal(wordPages(bookletKinds('sopa', 5)), 2);
	assert.equal(wordPages(bookletKinds('sudoku', 2)), 0);
	assert.equal(isWordMode('crucigrama'), true);
	assert.equal(isWordMode('kakuro'), false);
	assert.equal(isWordMode('laberinto'), false);
});
