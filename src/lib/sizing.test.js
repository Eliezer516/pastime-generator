import assert from 'node:assert/strict';
import test from 'node:test';
import { pageLayout } from './layout.js';
import { gridMaxFor, puzzleMarginFor } from './sizing.js';

const a4 = { w: 210, h: 297 };
const a6 = { w: 105, h: 148 };
const quarterLetter = { w: 54, h: 139.7 };

test('el margen automático es mayor en papeles grandes', () => {
	assert.equal(puzzleMarginFor(a4), 10);
	assert.equal(puzzleMarginFor(a6), 8);
});

test('el margen manual se limita al rango imprimible', () => {
	assert.equal(puzzleMarginFor(a4, 20), 20);
	assert.equal(puzzleMarginFor(a4, 0), 0);
	assert.equal(puzzleMarginFor(a4, -5), 0);
	assert.equal(puzzleMarginFor(a4, 90), 40);
});

test('el margen se reduce en celdas pequeñas para no comerse el puzle', () => {
	const normal = puzzleMarginFor(a4, 20, 4);
	const tiny = puzzleMarginFor(quarterLetter, 20, 4);
	assert.equal(normal, 20);
	assert.ok(tiny > 0 && tiny < 20);
	assert.ok(tiny <= Math.min(quarterLetter.w / 2, quarterLetter.h / 2) * 0.25 + 0.05);
});

test('un margen mayor reduce el tamaño de la cuadrícula', () => {
	const narrow = gridMaxFor({ mode: 'shikaku', paper: a4, margin: 20 });
	const wide = gridMaxFor({ mode: 'shikaku', paper: a4, margin: 5 });
	assert.ok(narrow < wide);

	const narrowTwo = gridMaxFor({ mode: 'shikaku', paper: a4, perSheet: 2, margin: 20 });
	const wideTwo = gridMaxFor({ mode: 'shikaku', paper: a4, perSheet: 2, margin: 5 });
	assert.ok(narrowTwo < wideTwo);
});

test('cada cuadrícula cabe en su celda con el margen alrededor', () => {
	for (const perSheet of [1, 2, 4]) {
		const layout = pageLayout(perSheet);
		const margin = puzzleMarginFor(a4, 20, perSheet);
		const max = gridMaxFor({ mode: 'sudoku', paper: a4, perSheet, margin: 20 });
		const cellWidth = a4.w / layout.cols - margin * 2;
		const cellHeight = a4.h / layout.rows - margin * 2;
		assert.ok(max <= cellWidth + 0.05);
		assert.ok(max <= cellHeight + 0.05);
	}
});

test('las combinaciones de papel pequeño y cuatro puzles no desbordan', () => {
	const margin = puzzleMarginFor(quarterLetter, 20, 4);
	const max = gridMaxFor({ mode: 'shikaku', paper: quarterLetter, perSheet: 4, margin: 20 });
	assert.ok(margin > 0);
	assert.ok(max > 0);
	assert.ok(max <= quarterLetter.w / 2 - margin * 2 + 0.05);
});
