import assert from 'node:assert/strict';
import test from 'node:test';
import { SHIKAKU_SIZES, countSolutions, makeShikaku } from './shikaku.js';

function roomsValid(puzzle) {
	const { size, rooms, regionOf, clueAt, clues } = puzzle;
	assert.equal(regionOf.length, size * size);
	assert.equal(clueAt.length, size * size);
	assert.equal(rooms.length, clues.length);

	const seen = new Set();
	const clueCells = new Set(clues.map((clue) => clue.cell));
	assert.equal(clueCells.size, rooms.length);
	for (const room of rooms) {
		assert.ok(room.cells.length > 0);
		assert.equal(room.clue.value, room.cells.length);
		assert.ok(room.cells.includes(room.clue.cell), 'la pista debe estar en su rectángulo');
		assert.ok(clueCells.has(room.clue.cell));
		assert.equal(clueAt[room.clue.cell], room.clue.value);
		for (const cell of room.cells) {
			assert.ok(!seen.has(cell), `casilla repetida: ${cell}`);
			seen.add(cell);
			assert.ok(cell >= 0 && cell < size * size);
		}
	}
	assert.equal(seen.size, size * size, 'hay casillas sin rectángulo');
}

test('genera shikakus con rectángulos que cubren el tablero y solución única', () => {
	for (const { id: size } of SHIKAKU_SIZES) {
		const puzzle = makeShikaku(size, 5);
		assert.equal(puzzle.size, size);
		roomsValid(puzzle);
		const { count, aborted } = countSolutions(puzzle, 2);
		assert.equal(aborted, false);
		assert.equal(count, 1, `${size} × ${size} debería tener una única solución`);
	}
});

test('la misma semilla repite el puzle y otra semilla lo cambia', () => {
	assert.deepEqual(makeShikaku(8, 42), makeShikaku(8, 42));
	assert.notDeepEqual(makeShikaku(8, 42).rooms, makeShikaku(8, 43).rooms);
});

test('ofrece cuadrículas de 6 × 6 a 12 × 12 y limita el tamaño', () => {
	assert.deepEqual(
		SHIKAKU_SIZES.map((size) => size.id),
		[6, 8, 10, 12]
	);
	assert.equal(makeShikaku(1, 1).size, 6);
	assert.equal(makeShikaku(99, 1).size, 12);
});

test('el contador de soluciones detecta los puzles ambiguos', () => {
	const ambiguous = {
		size: 2,
		clues: [
			{ cell: 0, value: 2 },
			{ cell: 3, value: 2 }
		]
	};
	const result = countSolutions(ambiguous, 2);
	assert.equal(result.aborted, false);
	assert.equal(result.count, 2);

	const aborted = countSolutions(ambiguous, 2, 0);
	assert.equal(aborted.aborted, true);
	assert.equal(aborted.count, 0);
});
