import assert from 'node:assert/strict';
import test from 'node:test';
import { KILLER_LEVELS, countSolutions, makeKillerSudoku } from './killer.js';

const SIZE = 9;

function validSudoku(solution) {
	const digits = '123456789';
	for (let row = 0; row < SIZE; row++) {
		const values = solution.slice(row * SIZE, row * SIZE + SIZE).join('');
		assert.equal([...values].sort().join(''), digits, `fila ${row}`);
	}
	for (let column = 0; column < SIZE; column++) {
		const values = Array.from({ length: SIZE }, (_, row) => solution[row * SIZE + column]).join('');
		assert.equal([...values].sort().join(''), digits, `columna ${column}`);
	}
	for (let box = 0; box < SIZE; box++) {
		const values = [];
		for (let row = 0; row < 3; row++) {
			for (let column = 0; column < 3; column++) {
				const index =
					(Math.floor(box / 3) * 3 + row) * SIZE + (box % 3) * 3 + column;
				values.push(solution[index]);
			}
		}
		assert.equal([...values].sort().join(''), digits, `caja ${box}`);
	}
}

function cagesValid(puzzle) {
	const { cages, cageOf, solution, givens } = puzzle;
	const seen = new Set();
	for (const cage of cages) {
		const values = cage.cells.map((cell) => solution[cell]);
		assert.equal(
			values.reduce((total, value) => total + value, 0),
			cage.sum,
			`la caja no suma ${cage.sum}`
		);
		assert.equal(new Set(values).size, values.length, 'una caja repite número');
		for (const cell of cage.cells) {
			assert.ok(!seen.has(cell), `casilla repetida: ${cell}`);
			seen.add(cell);
			assert.equal(cageOf[cell], cages.indexOf(cage));
			assert.ok(cell >= 0 && cell < SIZE * SIZE);
		}
	}
	assert.equal(seen.size, SIZE * SIZE, 'hay casillas sin caja');
	for (let index = 0; index < SIZE * SIZE; index++) {
		const given = givens[index];
		assert.ok(given === 0 || given === solution[index], 'una pista no coincide');
	}
}

test('genera killer sudokus de 9 × 9 con una solución única', () => {
	for (const level of KILLER_LEVELS) {
		const puzzle = makeKillerSudoku(level.id, 3);
		assert.equal(puzzle.size, SIZE);
		assert.equal(puzzle.solution.length, SIZE * SIZE);
		assert.equal(puzzle.cageOf.length, SIZE * SIZE);
		validSudoku(puzzle.solution);
		cagesValid(puzzle);
		const { count, aborted } = countSolutions(puzzle, 2);
		assert.equal(aborted, false);
		assert.equal(count, 1, `${level.id} debería tener una única solución`);
	}
});

test('la misma semilla repite el puzle y otra semilla lo cambia', () => {
	assert.deepEqual(makeKillerSudoku('medio', 42), makeKillerSudoku('medio', 42));
	assert.notDeepEqual(
		makeKillerSudoku('medio', 42).cages,
		makeKillerSudoku('medio', 43).cages
	);
});

test('la dificultad limita el tamaño de las cajas', () => {
	const limits = { principiante: 2, facil: 3, medio: 4, dificil: 5 };
	for (const level of KILLER_LEVELS) {
		const puzzle = makeKillerSudoku(level.id, 7);
		const max = Math.max(...puzzle.cages.map((cage) => cage.cells.length));
		assert.ok(max <= limits[level.id], `${level.id} debería usar cajas de hasta ${limits[level.id]}`);
	}

	const averages = KILLER_LEVELS.map((level) => {
		let total = 0;
		for (let seed = 1; seed <= 6; seed++) {
			total += makeKillerSudoku(level.id, seed).cages.length;
		}
		return total / 6;
	});
	for (let index = 1; index < averages.length; index++) {
		assert.ok(
			averages[index] < averages[index - 1],
			`${KILLER_LEVELS[index].label} debería tener menos cajas de media`
		);
	}
});

test('destapa las mismas pistas que un sudoku normal en cada nivel', () => {
	assert.deepEqual(
		KILLER_LEVELS.map((level) => level.label),
		['Principiante', 'Fácil', 'Medio', 'Difícil']
	);
	assert.deepEqual(
		KILLER_LEVELS.map((level) => level.clues),
		[45, 40, 30, 25]
	);
	for (const level of KILLER_LEVELS) {
		for (const seed of [1, 2, 3]) {
			const puzzle = makeKillerSudoku(level.id, seed);
			const givens = puzzle.givens.filter(Boolean).length;
			assert.equal(givens, level.clues, `${level.id} con semilla ${seed}`);
		}
	}
});

test('el contador de soluciones detecta los puzles ambiguos', () => {
	const cages = [];
	const cageOf = Array(SIZE * SIZE).fill(-1);
	for (let row = 0; row < SIZE; row++) {
		const cells = Array.from({ length: SIZE }, (_, column) => row * SIZE + column);
		for (const cell of cells) cageOf[cell] = cages.length;
		cages.push({ cells, sum: 45 });
	}

	const result = countSolutions({ size: SIZE, cages, cageOf }, 2);
	assert.equal(result.aborted, false);
	assert.equal(result.count, 2);

	const aborted = countSolutions({ size: SIZE, cages, cageOf }, 2, 0);
	assert.equal(aborted.aborted, true);
	assert.equal(aborted.count, 0);
});
