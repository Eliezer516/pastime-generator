import assert from 'node:assert/strict';
import test from 'node:test';
import {
	CALCUDOKU_LEVELS,
	CALCUDOKU_SIZES,
	countSolutions,
	makeCalcudoku
} from './calcudoku.js';

function latin(puzzle) {
	const { size, solution } = puzzle;
	for (let row = 0; row < size; row++) {
		const values = new Set();
		for (let column = 0; column < size; column++) {
			const value = solution[row * size + column];
			assert.ok(value >= 1 && value <= size, `valor fuera de rango en ${row},${column}`);
			values.add(value);
		}
		assert.equal(values.size, size, `fila ${row} repetida`);
	}
	for (let column = 0; column < size; column++) {
		const values = new Set();
		for (let row = 0; row < size; row++) values.add(solution[row * size + column]);
		assert.equal(values.size, size, `columna ${column} repetida`);
	}
}

function cagesValid(puzzle) {
	const { size, cages, cageOf, solution } = puzzle;
	const seen = new Set();
	for (const cage of cages) {
		const values = cage.cells.map((cell) => solution[cell]);
		if (cage.op === '=') {
			assert.equal(cage.cells.length, 1);
			assert.equal(values[0], cage.target);
		} else if (cage.op === '+') {
			assert.equal(values.reduce((total, value) => total + value, 0), cage.target);
		} else if (cage.op === '×') {
			assert.equal(values.reduce((total, value) => total * value, 1), cage.target);
		} else if (cage.op === '−') {
			assert.equal(cage.cells.length, 2);
			assert.equal(Math.abs(values[0] - values[1]), cage.target);
		} else if (cage.op === '÷') {
			assert.equal(cage.cells.length, 2);
			const max = Math.max(values[0], values[1]);
			const min = Math.min(values[0], values[1]);
			assert.equal(max / min, cage.target);
		} else {
			assert.fail(`operación desconocida: ${cage.op}`);
		}
		for (const cell of cage.cells) {
			assert.equal(cageOf[cell], cages.indexOf(cage));
			assert.ok(!seen.has(cell), `casilla repetida: ${cell}`);
			seen.add(cell);
			assert.ok(cell >= 0 && cell < size * size);
		}
	}
	assert.equal(seen.size, size * size, 'hay casillas sin caja');
}

test('genera un calcudoku cuadrado con una solución única', () => {
	for (const level of CALCUDOKU_LEVELS) {
		const puzzle = makeCalcudoku(4, level.id, 3);
		assert.equal(puzzle.size, 4);
		assert.equal(puzzle.solution.length, 16);
		assert.equal(puzzle.cageOf.length, 16);
		latin(puzzle);
		cagesValid(puzzle);
		const { count, aborted } = countSolutions(puzzle, 2);
		assert.equal(aborted, false);
		assert.equal(count, 1, `${level.id} debería tener una única solución`);
	}
});

test('la misma semilla repite el puzle y otra semilla lo cambia', () => {
	assert.deepEqual(makeCalcudoku(6, 'medio', 42), makeCalcudoku(6, 'medio', 42));
	assert.notDeepEqual(
		makeCalcudoku(6, 'medio', 42).cages,
		makeCalcudoku(6, 'medio', 43).cages
	);
});

test('las cuadrículas grandes y difíciles también son únicas', () => {
	const medium = makeCalcudoku(6, 'medio', 123);
	latin(medium);
	cagesValid(medium);
	assert.equal(countSolutions(medium, 2).count, 1);

	const hard = makeCalcudoku(9, 'dificil', 2);
	latin(hard);
	cagesValid(hard);
	const { count, aborted } = countSolutions(hard, 2);
	assert.equal(aborted, false);
	assert.equal(count, 1);
});

test('la dificultad limita el tamaño de las cajas', () => {
	const limits = { principiante: 2, facil: 3, medio: 4, dificil: 5 };
	for (const level of CALCUDOKU_LEVELS) {
		const puzzle = makeCalcudoku(7, level.id, 7);
		const max = Math.max(...puzzle.cages.map((cage) => cage.cells.length));
		assert.ok(max <= limits[level.id], `${level.id} debería usar cajas de hasta ${limits[level.id]}`);
	}

	const counts = CALCUDOKU_LEVELS.map((level) => makeCalcudoku(9, level.id, 7).cages.length);
	for (let index = 1; index < counts.length; index++) {
		assert.ok(
			counts[index] <= counts[index - 1],
			`${CALCUDOKU_LEVELS[index].label} (${counts[index]}) debería tener menos cajas que ${CALCUDOKU_LEVELS[index - 1].label} (${counts[index - 1]})`
		);
	}
});

test('ofrece cuadrículas de 4 × 4 a 9 × 9 y limita el tamaño', () => {
	assert.deepEqual(
		CALCUDOKU_SIZES.map((size) => size.id),
		[4, 5, 6, 7, 8, 9]
	);
	assert.deepEqual(
		CALCUDOKU_LEVELS.map((level) => level.label),
		['Principiante', 'Fácil', 'Medio', 'Difícil']
	);
	assert.equal(makeCalcudoku(1, 'medio', 5).size, 4);
	assert.equal(makeCalcudoku(99, 'medio', 5).size, 9);
});

test('el contador de soluciones detecta los puzles ambiguos', () => {
	const size = 4;
	const cages = [];
	const cageOf = Array(size * size).fill(-1);
	for (let column = 0; column < size; column++) {
		cages.push({ cells: [column, size + column], op: '+', target: 5 });
		cages.push({ cells: [2 * size + column, 3 * size + column], op: '+', target: 5 });
	}
	cages.forEach((cage, index) => {
		for (const cell of cage.cells) cageOf[cell] = index;
	});

	const result = countSolutions({ size, cages, cageOf }, 2);
	assert.equal(result.aborted, false);
	assert.equal(result.count, 2);

	const aborted = countSolutions({ size, cages, cageOf }, 2, 0);
	assert.equal(aborted.aborted, true);
	assert.equal(aborted.count, 0);
});
