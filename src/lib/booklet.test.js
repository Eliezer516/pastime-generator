import assert from 'node:assert/strict';
import test from 'node:test';
import { bookletKinds, isWordMode, wordPages } from './booklet.js';

test('el folleto alterna los cuatro tipos y empieza por el elegido', () => {
	assert.deepEqual(bookletKinds('sopa', 4), ['sopa', 'crucigrama', 'sudoku', 'kakuro']);
	assert.deepEqual(bookletKinds('sudoku', 4), ['sudoku', 'kakuro', 'sopa', 'crucigrama']);
	assert.deepEqual(bookletKinds('sopa', 6), [
		'sopa',
		'crucigrama',
		'sudoku',
		'kakuro',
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
	const kinds = bookletKinds('sopa', 6);
	assert.equal(wordPages(kinds), 4);
	assert.equal(wordPages(bookletKinds('sudoku', 2)), 0);
	assert.equal(isWordMode('crucigrama'), true);
	assert.equal(isWordMode('kakuro'), false);
});
