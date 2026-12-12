import assert from 'node:assert/strict';
import test from 'node:test';
import { MATH_LEVELS, countMathSolutions, makeMathCross } from './mathcross.js';

function valueAt(puzzle, point) {
	return puzzle.cells[point.row][point.column].value;
}

function checkEquations(puzzle, level) {
	const numbers = puzzle.cells.flat().filter((cell) => cell?.type === 'number');
	const operators = puzzle.cells.flat().filter((cell) => cell?.type === 'operator');
	const equals = puzzle.cells.flat().filter((cell) => cell?.type === 'equals');

	assert.equal(operators.length, puzzle.equations.length);
	assert.equal(equals.length, puzzle.equations.length);
	assert.ok(numbers.length > 0);
	for (const cell of numbers) {
		assert.ok(Number.isInteger(cell.value));
		assert.ok(cell.value >= 1 && cell.value <= level.max);
	}

	for (const equation of puzzle.equations) {
		const a = valueAt(puzzle, equation.a);
		const b = valueAt(puzzle, equation.b);
		const result = valueAt(puzzle, equation.result);
		let expected = null;
		if (equation.op === '+') expected = a + b;
		else if (equation.op === '-') expected = a - b;
		else if (equation.op === '×') expected = a * b;
		else if (equation.op === '÷') expected = a % b === 0 ? a / b : null;
		assert.equal(expected, result, `ecuación inválida: ${a} ${equation.op} ${b} = ${result}`);
	}
}

function checkUnique(puzzle) {
	const { count, aborted } = countMathSolutions(puzzle, 2);
	assert.equal(aborted, false);
	assert.equal(count, 1);
}

test('genera crucigramas matemáticos con ecuaciones válidas y solución única', () => {
	for (const level of MATH_LEVELS) {
		for (const seed of [3, 42, 1234]) {
			const puzzle = makeMathCross(level.id, seed);
			assert.equal(puzzle.level, level.id);
			assert.ok(puzzle.width >= 5 && puzzle.height >= 5);
			assert.ok(puzzle.equations.length >= level.minEquations, `${level.id}: pocas ecuaciones`);
			checkEquations(puzzle, level);
			checkUnique(puzzle);
		}
	}
});

test('oculta casillas para resolver y la dificultad cambia el reto', () => {
	const beginner = makeMathCross('principiante', 9);
	const hard = makeMathCross('dificil', 9);
	const hidden = (puzzle) =>
		puzzle.cells.flat().filter((cell) => cell?.type === 'number' && !cell.given).length;

	assert.ok(hidden(beginner) > 0);
	assert.ok(hidden(hard) > 0);
	assert.ok(beginner.equations.length < hard.equations.length);
	assert.ok(Math.max(...beginner.equations.map((equation) => valueAt(beginner, equation.result))) <= 20);
	assert.equal(
		MATH_LEVELS.map((level) => level.label).join(','),
		'Principiante,Fácil,Medio,Difícil'
	);
});

test('las cuadrículas no quedan demasiado alargadas', () => {
	// Una cuadrícula de 5 × 13 encogería mucho al imprimirla: el generador
	// prefiere disposiciones compactas en todas las dificultades.
	for (const level of MATH_LEVELS) {
		for (const seed of [6, 10, 14, 16, 22, 77, 1234]) {
			const puzzle = makeMathCross(level.id, seed);
			const aspect = puzzle.width / puzzle.height;
			assert.ok(aspect >= 0.7 && aspect <= 1.6, `${level.id}: ${puzzle.width} × ${puzzle.height}`);
		}
	}
});

test('la misma semilla repite el puzle y otra semilla lo cambia', () => {
	assert.deepEqual(makeMathCross('medio', 77), makeMathCross('medio', 77));
	assert.notDeepEqual(makeMathCross('medio', 77).cells, makeMathCross('medio', 78).cells);
});

test('el solucionador detecta ecuaciones ambiguas y sin solución', () => {
	const cells = [
		[
			{ type: 'number', value: 1, given: true },
			{ type: 'operator', value: '+', given: true },
			{ type: 'number', value: 2, given: false },
			{ type: 'equals', value: '=', given: true },
			{ type: 'number', value: 3, given: false }
		]
	];
	const equation = {
		op: '+',
		a: { row: 0, column: 0 },
		b: { row: 0, column: 2 },
		result: { row: 0, column: 4 }
	};

	const ambiguous = { width: 5, height: 1, cells, equations: [equation], max: 20 };
	assert.equal(countMathSolutions(ambiguous, 2).count, 2);

	const unique = structuredClone(ambiguous);
	unique.cells[0][2].given = true;
	unique.cells[0][4].given = true;
	assert.equal(countMathSolutions(unique, 3).count, 1);

	const impossible = structuredClone(unique);
	impossible.cells[0][0].value = 2;
	assert.equal(countMathSolutions(impossible, 3).count, 0);
});

test('las cuadrículas grandes y difíciles se generan rápido y son únicas', () => {
	const start = performance.now();
	const puzzles = Array.from({ length: 4 }, (_, index) =>
		makeMathCross('dificil', 500 + index * 7919)
	);
	for (const puzzle of puzzles) {
		checkEquations(puzzle, MATH_LEVELS.at(-1));
		checkUnique(puzzle);
	}
	assert.ok(performance.now() - start < 2000);
});
