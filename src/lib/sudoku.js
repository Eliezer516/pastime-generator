import { getSudoku } from 'sudoku-gen';

export const SUDOKU_LEVELS = [
	{ id: 'beginner', label: 'Principiante' },
	{ id: 'easy', label: 'Fácil' },
	{ id: 'medium', label: 'Medio' },
	{ id: 'hard', label: 'Difícil' },
	{ id: 'expert', label: 'Experto' }
];

// Principiante parte de un sudoku fácil y destapa algunas casillas más.
const BEGINNER_CLUES = 45;

function revealClues(puzzle, solution, target) {
	const hidden = [...puzzle]
		.map((value, index) => (value === '-' ? index : -1))
		.filter((index) => index !== -1);
	for (let i = hidden.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[hidden[i], hidden[j]] = [hidden[j], hidden[i]];
	}
	const clues = [...puzzle];
	const extra = Math.max(0, target - (81 - hidden.length));
	for (const index of hidden.slice(0, extra)) clues[index] = solution[index];
	return clues.join('');
}

export function makeSudoku(level = 'easy') {
	if (level === 'beginner') {
		const { puzzle, solution } = getSudoku('easy');
		return {
			puzzle: revealClues(puzzle, solution, BEGINNER_CLUES),
			solution,
			difficulty: 'beginner'
		};
	}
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
