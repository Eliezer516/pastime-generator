import assert from 'node:assert/strict';
import test from 'node:test';
import { makeKakuro, kakuroRuns, KAKURO_SIZES } from './kakuro.js';

function runs(board, row, col, dRow, dCol) {
	const values = [];
	let y = row + dRow;
	let x = col + dCol;
	while (board[y]?.[x]?.type === 'num') {
		values.push(board[y][x].value);
		y += dRow;
		x += dCol;
	}
	return values;
}

test('makeKakuro genera un tablero cuadrado con pistas arriba y a la izquierda', () => {
	const { width, height, board } = makeKakuro(10, 42);

	assert.equal(width, 11);
	assert.equal(height, 11);
	assert.equal(board.length, 11);
	assert.ok(board.every((row) => row.length === 11));
	board[0].forEach((cell) => assert.equal(cell.type, 'hint'));
	board.forEach((row) => assert.equal(row[0].type, 'hint'));
});

test('cada corredor suma su pista y no repite números', () => {
	const { board } = makeKakuro(10, 7);

	board.forEach((row, y) =>
		row.forEach((cell, x) => {
			if (cell.type !== 'num') return;
			assert.ok(cell.value >= 1 && cell.value <= 9);

			let startX = x;
			while (board[y][startX - 1].type === 'num') startX--;
			const across = runs(board, y, startX - 1, 0, 1);
			const hintH = board[y][startX - 1];
			assert.equal(hintH.type, 'hint');
			assert.equal(across.reduce((a, b) => a + b, 0), hintH.hintH);
			assert.equal(new Set(across).size, across.length);

			let startY = y;
			while (board[startY - 1][x].type === 'num') startY--;
			const down = runs(board, startY - 1, x, 1, 0);
			const hintV = board[startY - 1][x];
			assert.equal(hintV.type, 'hint');
			assert.equal(down.reduce((a, b) => a + b, 0), hintV.hintV);
			assert.equal(new Set(down).size, down.length);
		})
	);
});

test('las tiradas no pasan de 9 casillas', () => {
	for (const size of [4, 6, 8, 10, 12]) {
		assert.ok(kakuroRuns(makeKakuro(size, 99).board) <= 9);
	}
});

test('es determinista con la misma semilla y cambia con otra', () => {
	const first = makeKakuro(8, 123);
	const again = makeKakuro(8, 123);
	const other = makeKakuro(8, 124);

	assert.deepEqual(first.board, again.board);
	assert.notDeepEqual(first.board, other.board);
});

test('ajusta el tamaño al rango permitido', () => {
	assert.equal(makeKakuro(2, 5).width, 5);
	assert.equal(makeKakuro(30, 5).width, 13);
});

test('ofrece cuadrículas de 4 × 4 a 12 × 12', () => {
	assert.deepEqual(
		KAKURO_SIZES.map((size) => size.id),
		[4, 5, 6, 7, 8, 9, 10, 11, 12]
	);
	for (const size of KAKURO_SIZES) {
		assert.equal(makeKakuro(size.id, 5).width, size.id + 1);
	}
});
