import assert from 'node:assert/strict';
import test from 'node:test';
import { pageLayout, showsCutGuides } from './layout.js';

test('reparte los puzles en una o dos columnas', () => {
	assert.deepEqual(pageLayout(1), { count: 1, cols: 1, rows: 1 });
	assert.deepEqual(pageLayout(2), { count: 2, cols: 1, rows: 2 });
	assert.deepEqual(pageLayout(4), { count: 4, cols: 2, rows: 2 });
	assert.deepEqual(pageLayout(3), { count: 1, cols: 1, rows: 1 });
});

test('las guías de corte aparecen con cuatro puzles en cualquier papel', () => {
	assert.equal(showsCutGuides(4), true);
	assert.equal(showsCutGuides(2), false);
	assert.equal(showsCutGuides(1), false);
	assert.equal(showsCutGuides(4, true), false);
});
