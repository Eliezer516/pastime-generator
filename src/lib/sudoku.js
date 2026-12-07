import { getSudoku } from 'sudoku-gen';

export const SUDOKU_LEVELS = [
	{ id: 'easy', label: 'Fácil' },
	{ id: 'medium', label: 'Medio' },
	{ id: 'hard', label: 'Difícil' },
	{ id: 'expert', label: 'Experto' }
];

export function makeSudoku(level = 'easy') {
	const { puzzle, solution, difficulty } = getSudoku(level);
	return { puzzle, solution, difficulty };
}

export function sudokuCells(puzzle, solution, solved = false) {
	return Array.from({ length: 81 }, (_, index) => {
		const given = puzzle[index] !== '-';
		return {
			given,
			value: solved ? solution[index] : given ? puzzle[index] : ''
		};
	});
}
