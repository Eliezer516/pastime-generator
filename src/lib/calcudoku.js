// Generador de calcudokus (KenKen). Cada fila y cada columna contienen los
// números del 1 al tamaño sin repetir, y cada caja indica la operación y el
// resultado que deben alcanzar sus casillas.
//
// La dificultad cambia el tamaño de las cajas: las principiantes usan cajas de
// una o dos casillas y las difíciles llegan a cinco. Cada puzle se comprueba
// con un solucionador para que tenga una única solución.

import { random } from './wordsearch.js';

export const CALCUDOKU_SIZES = Array.from({ length: 6 }, (_, index) => {
	const size = index + 4;
	return { id: size, label: `${size} × ${size}` };
});

export const CALCUDOKU_LEVELS = [
	{ id: 'principiante', label: 'Principiante', maxCage: 2, sizes: [1, 2, 2, 2], multiply: 0.2 },
	{ id: 'facil', label: 'Fácil', maxCage: 3, sizes: [1, 2, 2, 3], multiply: 0.3 },
	{ id: 'medio', label: 'Medio', maxCage: 4, sizes: [1, 2, 3, 3, 4], multiply: 0.45 },
	{ id: 'dificil', label: 'Difícil', maxCage: 5, sizes: [2, 3, 3, 4, 4, 5], multiply: 0.6 }
];

const MIN_SIZE = 4;
const MAX_SIZE = 9;
const MAX_ATTEMPTS = 30;

const DIRECTIONS = [
	[-1, 0],
	[1, 0],
	[0, -1],
	[0, 1]
];

function calcudokuSize(value) {
	const size = Math.round(Number(value));
	if (!Number.isFinite(size)) return 6;
	return Math.min(MAX_SIZE, Math.max(MIN_SIZE, size));
}

function levelConfig(level) {
	return CALCUDOKU_LEVELS.find((item) => item.id === level) ?? CALCUDOKU_LEVELS[2];
}

function hashSeed(seed) {
	let state = 2166136261;
	for (const char of String(seed)) {
		state ^= char.charCodeAt(0);
		state = Math.imul(state, 16777619);
	}
	return state >>> 0;
}

function shuffle(list, rand) {
	for (let index = list.length - 1; index > 0; index--) {
		const swap = Math.floor(rand() * (index + 1));
		[list[index], list[swap]] = [list[swap], list[index]];
	}
	return list;
}

function gcd(a, b) {
	while (b) {
		[a, b] = [b, a % b];
	}
	return a;
}

function latinSquare(size, rand) {
	const steps = [];
	for (let step = 1; step < size; step++) {
		if (gcd(step, size) === 1) steps.push(step);
	}
	const step = steps[Math.floor(rand() * steps.length)];

	const rows = shuffle([...Array(size).keys()], rand);
	const columns = shuffle([...Array(size).keys()], rand);
	const symbols = shuffle([...Array(size).keys()].map((value) => value + 1), rand);
	const solution = Array(size * size).fill(0);

	for (let row = 0; row < size; row++) {
		for (let column = 0; column < size; column++) {
			solution[rows[row] * size + columns[column]] = symbols[(row * step + column) % size];
		}
	}
	return solution;
}

function partition(size, level, rand) {
	const cellCount = size * size;
	const cageOf = Array(cellCount).fill(-1);
	const cages = [];
	const order = shuffle([...Array(cellCount).keys()], rand);
	const maxCage = Math.min(level.maxCage, Math.ceil(size / 2) + 1);

	for (const start of order) {
		if (cageOf[start] !== -1) continue;

		const cage = [start];
		cageOf[start] = cages.length;
		const wanted = level.sizes[Math.floor(rand() * level.sizes.length)];
		const target = Math.min(wanted, maxCage);

		while (cage.length < target) {
			const options = [];
			for (const cell of cage) {
				const row = Math.floor(cell / size);
				const column = cell % size;
				for (const [dRow, dColumn] of DIRECTIONS) {
					const nextRow = row + dRow;
					const nextColumn = column + dColumn;
					if (nextRow < 0 || nextColumn < 0 || nextRow >= size || nextColumn >= size) continue;
					const next = nextRow * size + nextColumn;
					if (cageOf[next] === -1) options.push(next);
				}
			}
			if (!options.length) break;
			const next = options[Math.floor(rand() * options.length)];
			cageOf[next] = cages.length;
			cage.push(next);
		}

		cages.push(cage);
	}

	return cages;
}

function operationFor(values, level, rand) {
	if (values.length === 1) return { op: '=', target: values[0] };

	if (values.length === 2) {
		const [a, b] = values;
		const options = [
			{ op: '+', target: a + b },
			{ op: '×', target: a * b }
		];
		if (a !== b) {
			options.push({ op: '−', target: Math.abs(a - b) });
			const max = Math.max(a, b);
			const min = Math.min(a, b);
			if (max % min === 0) options.push({ op: '÷', target: max / min });
		}
		return options[Math.floor(rand() * options.length)];
	}

	const sum = values.reduce((total, value) => total + value, 0);
	const product = values.reduce((total, value) => total * value, 1);
	return rand() < level.multiply ? { op: '×', target: product } : { op: '+', target: sum };
}

function buildPuzzle(size, solution, cellsList, level, rand) {
	const cageOf = Array(size * size).fill(-1);
	const clues = Array(size * size).fill(null);
	const cages = cellsList.map((cells, index) => {
		for (const cell of cells) cageOf[cell] = index;
		const values = cells.map((cell) => solution[cell]);
		const { op, target } = operationFor(values, level, rand);
		const clueCell = Math.min(...cells);
		clues[clueCell] = op === '=' ? String(target) : `${target}${op}`;
		return { cells, op, target };
	});

	return { size, solution, cages, cageOf, clues };
}

function countValue(combo, value) {
	let count = 0;
	for (const item of combo) {
		if (item === value) count++;
	}
	return count;
}

// Combinaciones de valores (sin importar el orden) que pueden llenar una caja.
// Se calculan una sola vez por consulta y sirven para podar el solucionador.
function cageCombos(cage, size) {
	const length = cage.cells.length;
	const target = cage.target;

	if (cage.op === '=') return [[target]];

	if (cage.op === '−') {
		const combos = [];
		for (let low = 1; low + target <= size; low++) combos.push([low, low + target]);
		return combos;
	}

	if (cage.op === '÷') {
		const combos = [];
		for (let low = 1; low * target <= size; low++) combos.push([low, low * target]);
		return combos;
	}

	const combos = [];
	const current = [];

	const visit = (start, sum, product) => {
		const remaining = length - current.length;
		if (remaining === 0) {
			if (cage.op === '+' ? sum === target : product === target) combos.push([...current]);
			return;
		}

		for (let value = start; value <= size; value++) {
			if (cage.op === '+') {
				const nextSum = sum + value;
				if (nextSum + (remaining - 1) * value > target) break;
				if (nextSum + (remaining - 1) * size < target) continue;
				current.push(value);
				visit(value, nextSum, product);
				current.pop();
			} else {
				const nextProduct = product * value;
				if (nextProduct > target) break;
				if (nextProduct * size ** (remaining - 1) < target) continue;
				current.push(value);
				visit(value, sum, nextProduct);
				current.pop();
			}
		}
	};

	visit(1, 0, 1);
	return combos;
}

function popcount(mask) {
	let count = 0;
	while (mask) {
		mask &= mask - 1;
		count++;
	}
	return count;
}

function maskOf(combos, assigned, size) {
	let mask = 0;
	for (const combo of combos) {
		for (let value = 1; value <= size; value++) {
			if (countValue(combo, value) > assigned[value]) mask |= 1 << value;
		}
	}
	return mask;
}

// Cuenta soluciones (hasta `limit`) propagando las combinaciones posibles de
// cada caja. Devuelve también si se agotó el límite de nodos.
export function countSolutions(puzzle, limit = 2, maxNodes = 200000) {
	const { size, cages, cageOf } = puzzle;
	const total = size * size;
	const fullMask = (1 << (size + 1)) - 2;
	const values = Array(total).fill(0);
	const rowMask = Array(size).fill(0);
	const columnMask = Array(size).fill(0);
	const alive = cages.map((cage) => cageCombos(cage, size));
	const assigned = cages.map(() => Array(size + 1).fill(0));
	const cageMask = cages.map((cage, index) => maskOf(alive[index], assigned[index], size));

	let solutions = 0;
	let nodes = 0;
	let aborted = false;

	const search = () => {
		if (aborted || solutions >= limit) return;
		if (++nodes > maxNodes) {
			aborted = true;
			return;
		}

		let bestIndex = -1;
		let bestMask = 0;
		let bestCount = size + 1;
		for (let index = 0; index < total; index++) {
			if (values[index]) continue;
			const row = Math.floor(index / size);
			const column = index % size;
			const mask =
				fullMask & ~(rowMask[row] | columnMask[column]) & cageMask[cageOf[index]];
			if (!mask) return;
			const count = popcount(mask);
			if (count < bestCount) {
				bestIndex = index;
				bestMask = mask;
				bestCount = count;
				if (count === 1) break;
			}
		}

		if (bestIndex === -1) {
			solutions++;
			return;
		}

		const row = Math.floor(bestIndex / size);
		const column = bestIndex % size;
		const cage = cageOf[bestIndex];

		for (let value = 1; value <= size; value++) {
			const bit = 1 << value;
			if (!(bestMask & bit)) continue;

			const previousMask = cageMask[cage];
			const previousAlive = alive[cage];
			assigned[cage][value]++;
			values[bestIndex] = value;
			rowMask[row] |= bit;
			columnMask[column] |= bit;

			const needed = assigned[cage][value];
			const kept = [];
			for (const combo of previousAlive) {
				if (countValue(combo, value) >= needed) kept.push(combo);
			}
			alive[cage] = kept;
			cageMask[cage] = maskOf(kept, assigned[cage], size);

			search();

			cageMask[cage] = previousMask;
			alive[cage] = previousAlive;
			assigned[cage][value]--;
			values[bestIndex] = 0;
			rowMask[row] &= ~bit;
			columnMask[column] &= ~bit;
			if (aborted || solutions >= limit) return;
		}
	};

	search();
	return { count: solutions, aborted };
}

function rebuild(size, solution, cages) {
	const cageOf = Array(size * size).fill(-1);
	const clues = Array(size * size).fill(null);
	cages.forEach((cage, index) => {
		for (const cell of cage.cells) cageOf[cell] = index;
		const clueCell = Math.min(...cage.cells);
		clues[clueCell] = cage.op === '=' ? String(cage.target) : `${cage.target}${cage.op}`;
	});
	return { size, solution, cages, cageOf, clues };
}

// Si ninguna tirada sale única, se parte la caja más grande en casillas
// sueltas hasta que la solución sea única. Así nunca se imprime un puzle
// con varias soluciones.
function splitLargestCage(puzzle) {
	let largest = -1;
	puzzle.cages.forEach((cage, index) => {
		if (
			cage.cells.length > 1 &&
			(largest === -1 || cage.cells.length > puzzle.cages[largest].cells.length)
		) {
			largest = index;
		}
	});
	if (largest === -1) return null;

	const target = puzzle.cages[largest];
	const singles = target.cells.map((cell) => ({
		cells: [cell],
		op: '=',
		target: puzzle.solution[cell]
	}));
	const cages = [
		...puzzle.cages.slice(0, largest),
		...singles,
		...puzzle.cages.slice(largest + 1)
	];
	return rebuild(puzzle.size, puzzle.solution, cages);
}

export function makeCalcudoku(cellSize = 6, level = 'medio', seed = 1) {
	const size = calcudokuSize(cellSize);
	const config = levelConfig(level);
	const rand = random(hashSeed(seed));
	let fallback = null;

	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		const solution = latinSquare(size, rand);
		const cellsList = partition(size, config, rand);
		const puzzle = buildPuzzle(size, solution, cellsList, config, rand);
		fallback = puzzle;
		const { count, aborted } = countSolutions(puzzle, 2);
		if (!aborted && count === 1) return puzzle;
	}

	let repaired = fallback;
	while (repaired) {
		const { count, aborted } = countSolutions(repaired, 2);
		if (!aborted && count === 1) return repaired;
		repaired = splitLargestCage(repaired);
	}
	return fallback;
}
