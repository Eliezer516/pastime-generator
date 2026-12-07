import assert from 'node:assert/strict';
import test from 'node:test';
import { makeSudoku, sudokuCells } from './sudoku.js';

function isValidSolution(solution) {
	const digits = '123456789';
	const groups = [];

	for (let row = 0; row < 9; row++) {
		groups.push(solution.slice(row * 9, row * 9 + 9));
	}
	for (let col = 0; col < 9; col++) {
		groups.push(Array.from({ length: 9 }, (_, row) => solution[row * 9 + col]).join(''));
	}
	for (let box = 0; box < 9; box++) {
		const values = [];
		for (let row = 0; row < 3; row++) {
			for (let col = 0; col < 3; col++) {
				values.push(solution[(Math.floor(box / 3) * 3 + row) * 9 + (box % 3) * 3 + col]);
			}
		}
		groups.push(values.join(''));
	}

	return groups.every((group) => [...group].sort().join('') === digits);
}

test('makeSudoku devuelve un puzle de 81 casillas con su solución', () => {
	const sudoku = makeSudoku('medium');

	assert.equal(sudoku.puzzle.length, 81);
	assert.equal(sudoku.solution.length, 81);
	assert.equal(sudoku.difficulty, 'medium');
	assert.match(sudoku.puzzle, /-/);
	assert.match(sudoku.solution, /^[1-9]{81}$/);
	assert.ok(isValidSolution(sudoku.solution));
	assert.ok(
		[...sudoku.puzzle].every(
			(value, index) => value === '-' || value === sudoku.solution[index]
		)
	);
});

test('makeSudoku principiante tiene más pistas que el fácil', () => {
	const sudoku = makeSudoku('beginner');
	const clues = [...sudoku.puzzle].filter((value) => value !== '-').length;

	assert.equal(sudoku.difficulty, 'beginner');
	assert.equal(sudoku.puzzle.length, 81);
	assert.equal(clues, 45);
	assert.ok(isValidSolution(sudoku.solution));
	assert.ok(
		[...sudoku.puzzle].every(
			(value, index) => value === '-' || value === sudoku.solution[index]
		)
	);
	assert.ok(clues > [...makeSudoku('easy').puzzle].filter((value) => value !== '-').length);
});

test('sudokuCells respeta las pistas y rellena la solución', () => {
	const { puzzle, solution } = makeSudoku('easy');
	const givens = sudokuCells(puzzle, solution);
	const solved = sudokuCells(puzzle, solution, true);

	assert.equal(givens.length, 81);
	assert.equal(givens.filter((cell) => cell.given).length, [...puzzle].filter((v) => v !== '-').length);
	assert.ok(givens.every((cell) => (cell.given ? /[1-9]/.test(cell.value) : cell.value === '')));
	assert.ok(solved.every((cell) => /[1-9]/.test(cell.value)));
	assert.equal(solved.map((cell) => cell.value).join(''), solution);
});
