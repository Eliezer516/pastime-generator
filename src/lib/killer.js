// Generador de killer sudokus. Es un sudoku de 9 × 9 en el que las casillas se
// agrupan en cajas con una suma: los números de cada caja suman esa cifra y no
// se repiten dentro de ella. Cada puzle se comprueba con un solucionador para
// que tenga una única solución; si una caja deja varias soluciones, se separa
// en cajas más pequeñas hasta cerrarla.

import { random } from './wordsearch.js';

// Cada nivel destapa la misma cantidad de casillas que un sudoku normal:
// 45 en principiante, 40 en fácil, 30 en medio y 25 en difícil. Las cajas más
// grandes (y por tanto con sumas menos evidentes) suben un poco más la dificultad.
export const KILLER_LEVELS = [
	{ id: 'principiante', label: 'Principiante', maxCage: 2, sizes: [1, 2, 2], clues: 45 },
	{ id: 'facil', label: 'Fácil', maxCage: 3, sizes: [1, 2, 2, 3], clues: 40 },
	{ id: 'medio', label: 'Medio', maxCage: 4, sizes: [1, 2, 3, 3, 4], clues: 30 },
	{ id: 'dificil', label: 'Difícil', maxCage: 5, sizes: [2, 3, 4, 4, 5], clues: 25 }
];

const SIZE = 9;
const CELLS = SIZE * SIZE;
const MAX_ATTEMPTS = 18;
const NODE_LIMIT = 30000;
const DIRECTIONS = [
	[-1, 0],
	[1, 0],
	[0, -1],
	[0, 1]
];

const COMBO_CACHE = new Map();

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

function levelConfig(level) {
	return KILLER_LEVELS.find((item) => item.id === level) ?? KILLER_LEVELS[1];
}

// Sudoku completo y válido. Se parte de un patrón base y se barajan filas,
// columnas y números.
function makeSolution(rand) {
	const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);
	const bands = shuffle([0, 1, 2], rand);
	const rows = bands.flatMap((band) =>
		shuffle([0, 1, 2], rand).map((row) => band * 3 + row)
	);
	const stacks = shuffle([0, 1, 2], rand);
	const columns = stacks.flatMap((stack) =>
		shuffle([0, 1, 2], rand).map((column) => stack * 3 + column)
	);
	const solution = Array(CELLS);
	for (let row = 0; row < SIZE; row++) {
		for (let column = 0; column < SIZE; column++) {
			const base = (row * 3 + Math.floor(row / 3) + column) % 9;
			solution[rows[row] * SIZE + columns[column]] = digits[base];
		}
	}
	return solution;
}

// Reparte las casillas en cajas contiguas. No se juntan dos casillas con el
// mismo número para que la suma de la caja no repita cifras.
function partition(solution, config, rand) {
	const cageOf = Array(CELLS).fill(-1);
	const cages = [];
	const order = shuffle([...Array(CELLS).keys()], rand);

	for (const start of order) {
		if (cageOf[start] !== -1) continue;
		const cage = [start];
		cageOf[start] = cages.length;
		const wanted = config.sizes[Math.floor(rand() * config.sizes.length)];
		const target = Math.min(wanted, config.maxCage);

		while (cage.length < target) {
			const used = new Set(cage.map((cell) => solution[cell]));
			const options = new Set();
			for (const cell of cage) {
				const row = Math.floor(cell / SIZE);
				const column = cell % SIZE;
				for (const [dRow, dColumn] of DIRECTIONS) {
					const nextRow = row + dRow;
					const nextColumn = column + dColumn;
					if (nextRow < 0 || nextColumn < 0 || nextRow >= SIZE || nextColumn >= SIZE) {
						continue;
					}
					const next = nextRow * SIZE + nextColumn;
					if (cageOf[next] !== -1 || used.has(solution[next])) continue;
					options.add(next);
				}
			}
			if (!options.size) break;
			const choices = [...options];
			const next = choices[Math.floor(rand() * choices.length)];
			cageOf[next] = cages.length;
			cage.push(next);
		}

		cage.sort((a, b) => a - b);
		cages.push(cage);
	}

	return mergeSingles(cages, cageOf, solution, config.maxCage);
}

// Una casilla suelta se une a una caja vecina si no repite número y la caja
// resultante no supera el tamaño máximo. Así las cajas no quedan llenas de
// casillas aisladas.
function mergeSingles(cages, cageOf, solution, maxCage) {
	for (let index = 0; index < cages.length; index++) {
		const single = cages[index];
		if (single.length !== 1) continue;
		const cell = single[0];
		const row = Math.floor(cell / SIZE);
		const column = cell % SIZE;
		const candidates = new Map();

		for (const [dRow, dColumn] of DIRECTIONS) {
			const nextRow = row + dRow;
			const nextColumn = column + dColumn;
			if (nextRow < 0 || nextColumn < 0 || nextRow >= SIZE || nextColumn >= SIZE) continue;
			const neighbor = nextRow * SIZE + nextColumn;
			const neighborCage = cageOf[neighbor];
			if (neighborCage === index) continue;
			const target = cages[neighborCage];
			if (target.length >= maxCage) continue;
			if (target.some((other) => solution[other] === solution[cell])) continue;
			candidates.set(neighborCage, target);
		}

		if (!candidates.size) continue;
		let best = -1;
		for (const [candidate, target] of candidates) {
			if (best === -1 || target.length < cages[best].length) best = candidate;
		}
		cages[best].push(cell);
		cages[best].sort((a, b) => a - b);
		cageOf[cell] = best;
		cages[index] = [];
	}

	const kept = [];
	const remap = Array(cages.length).fill(-1);
	cages.forEach((cage, index) => {
		if (!cage.length) return;
		remap[index] = kept.length;
		kept.push({ cells: cage, sum: cage.reduce((total, cell) => total + solution[cell], 0) });
	});
	for (let cell = 0; cell < CELLS; cell++) cageOf[cell] = remap[cageOf[cell]];
	return kept.map((cage) => cage.cells);
}

function buildPuzzle(solution, cellsList) {
	const cages = cellsList.map((cells) => ({
		cells: [...cells],
		sum: cells.reduce((total, cell) => total + solution[cell], 0)
	}));
	return rebuild(solution, cages);
}

function rebuild(solution, cages, givens = Array(CELLS).fill(0)) {
	const cageOf = Array(CELLS).fill(-1);
	cages.forEach((cage, index) => {
		for (const cell of cage.cells) cageOf[cell] = index;
	});
	return { size: SIZE, solution, cages, cageOf, givens };
}

// Combinaciones de cifras distintas (1–9) que suman `sum` y ocupan `length`
// casillas. Se guardan en caché porque se repiten mucho entre puzles.
function combinations(length, sum) {
	const key = `${length}:${sum}`;
	const cached = COMBO_CACHE.get(key);
	if (cached) return cached;

	const found = [];
	const current = [];
	const visit = (start, remaining, total) => {
		if (remaining === 0) {
			if (total === sum) found.push([...current]);
			return;
		}
		for (let value = start; value <= 9; value++) {
			const next = total + value;
			if (next + (remaining - 1) * (value + 1) > sum) break;
			if (next + (remaining - 1) * 9 < sum) continue;
			current.push(value);
			visit(value + 1, remaining - 1, next);
			current.pop();
		}
	};
	visit(1, length, 0);
	COMBO_CACHE.set(key, found);
	return found;
}

function popcount(mask) {
	let count = 0;
	while (mask) {
		mask &= mask - 1;
		count++;
	}
	return count;
}

function maskOf(combos, assigned) {
	let mask = 0;
	for (const combo of combos) {
		for (const value of combo) {
			if (!assigned[value]) mask |= 1 << value;
		}
	}
	return mask;
}

// Cuenta soluciones (hasta `limit`) combinando sudoku y sumas de cajas.
export function countSolutions(puzzle, limit = 2, maxNodes = NODE_LIMIT) {
	const { cages, cageOf } = puzzle;
	const values = Array(CELLS).fill(0);
	const rowMask = Array(SIZE).fill(0);
	const columnMask = Array(SIZE).fill(0);
	const boxMask = Array(SIZE).fill(0);
	const fullMask = (1 << (SIZE + 1)) - 2;
	const alive = cages.map((cage) => combinations(cage.cells.length, cage.sum));
	const assigned = cages.map(() => Array(SIZE + 1).fill(0));
	const givens = puzzle.givens ?? [];

	for (let index = 0; index < CELLS; index++) {
		const value = givens[index] ?? 0;
		if (!value) continue;
		const row = Math.floor(index / SIZE);
		const column = index % SIZE;
		const box = Math.floor(row / 3) * 3 + Math.floor(column / 3);
		const bit = 1 << value;
		if (rowMask[row] & bit || columnMask[column] & bit || boxMask[box] & bit) {
			return { count: 0, aborted: false };
		}
		values[index] = value;
		rowMask[row] |= bit;
		columnMask[column] |= bit;
		boxMask[box] |= bit;
		assigned[cageOf[index]][value]++;
	}

	for (let cage = 0; cage < cages.length; cage++) {
		const counts = assigned[cage];
		alive[cage] = alive[cage].filter((combo) => {
			const used = Array(SIZE + 1).fill(0);
			for (const value of combo) used[value]++;
			for (let value = 1; value <= SIZE; value++) {
				if (used[value] < counts[value]) return false;
			}
			return true;
		});
		if (!alive[cage].length) return { count: 0, aborted: false };
	}

	const cageMask = cages.map((cage, index) => maskOf(alive[index], assigned[index]));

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
		let bestCount = SIZE + 1;
		for (let index = 0; index < CELLS; index++) {
			if (values[index]) continue;
			const row = Math.floor(index / SIZE);
			const column = index % SIZE;
			const box = Math.floor(row / 3) * 3 + Math.floor(column / 3);
			const mask =
				fullMask &
				~(rowMask[row] | columnMask[column] | boxMask[box]) &
				cageMask[cageOf[index]];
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

		const row = Math.floor(bestIndex / SIZE);
		const column = bestIndex % SIZE;
		const box = Math.floor(row / 3) * 3 + Math.floor(column / 3);
		const cage = cageOf[bestIndex];

		for (let value = 1; value <= SIZE; value++) {
			const bit = 1 << value;
			if (!(bestMask & bit)) continue;

			const previousMask = cageMask[cage];
			const previousAlive = alive[cage];
			const assignedCount = assigned[cage][value];
			assigned[cage][value]++;
			values[bestIndex] = value;
			rowMask[row] |= bit;
			columnMask[column] |= bit;
			boxMask[box] |= bit;

			const kept = [];
			for (const combo of previousAlive) {
				let count = 0;
				for (const item of combo) {
					if (item === value) count++;
				}
				if (count >= assigned[cage][value]) kept.push(combo);
			}
			alive[cage] = kept;
			cageMask[cage] = maskOf(kept, assigned[cage]);

			search();

			cageMask[cage] = previousMask;
			alive[cage] = previousAlive;
			assigned[cage][value] = assignedCount;
			values[bestIndex] = 0;
			rowMask[row] &= ~bit;
			columnMask[column] &= ~bit;
			boxMask[box] &= ~bit;
			if (aborted || solutions >= limit) return;
		}
	};

	search();
	return { count: solutions, aborted, nodes };
}

// Añade como pista el número de una casilla. Las cajas no cambian: la pista
// ayuda a cerrar la solución sin convertir la caja en una casilla suelta.
function addGiven(puzzle) {
	let target = -1;
	for (let index = 0; index < puzzle.cages.length; index++) {
		const cage = puzzle.cages[index];
		if (!cage.cells.some((cell) => !puzzle.givens[cell])) continue;
		if (target === -1 || cage.cells.length > puzzle.cages[target].cells.length) target = index;
	}
	if (target === -1) return null;

	const cage = puzzle.cages[target];
	for (let index = cage.cells.length - 1; index >= 0; index--) {
		const cell = cage.cells[index];
		if (puzzle.givens[cell]) continue;
		const givens = [...puzzle.givens];
		givens[cell] = puzzle.solution[cell];
		return { ...puzzle, givens };
	}
	return null;
}

// Destapa casillas hasta llegar al número de pistas del nivel. Primero se
// evita completar una caja para que su suma siga aportando información; si
// hiciera falta, se completa alguna.
function revealToTarget(puzzle, target, rand) {
	const current = puzzle.givens.filter(Boolean).length;
	if (current >= target) return puzzle;

	const hidden = [];
	for (let index = 0; index < CELLS; index++) {
		if (!puzzle.givens[index]) hidden.push(index);
	}
	shuffle(hidden, rand);

	const givens = [...puzzle.givens];
	const hiddenPerCage = puzzle.cages.map((cage) =>
		cage.cells.reduce((total, cell) => total + (givens[cell] ? 0 : 1), 0)
	);
	let revealed = current;

	for (const cell of hidden) {
		if (revealed >= target) break;
		const cage = puzzle.cageOf[cell];
		if (hiddenPerCage[cage] <= 1) continue;
		givens[cell] = puzzle.solution[cell];
		hiddenPerCage[cage]--;
		revealed++;
	}

	for (const cell of hidden) {
		if (revealed >= target) break;
		if (givens[cell]) continue;
		givens[cell] = puzzle.solution[cell];
		revealed++;
	}

	return { ...puzzle, givens };
}

export function makeKillerSudoku(level = 'medio', seed = 1, options = {}) {
	const config = levelConfig(level);
	const rand = random(hashSeed(seed));
	const nodeLimit = options.nodeLimit ?? NODE_LIMIT;
	const targetClues = options.clues ?? config.clues;
	let fallback = null;

	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		const solution = makeSolution(rand);
		const cages = partition(solution, config, rand);
		// Se destapan las pistas del nivel antes de comprobar la solución: así el
		// solucionador trabaja con el mismo tablero que se va a imprimir y la
		// comprobación es mucho más rápida que partiendo de cero pistas.
		const puzzle = revealToTarget(
			buildPuzzle(solution, cages),
			targetClues,
			rand
		);
		fallback = puzzle;

		const { count, aborted, nodes } = countSolutions(puzzle, 2, nodeLimit);
		if (!aborted && count === 1) {
			if (typeof process !== 'undefined' && process.env?.KILLER_DEBUG) {
				console.log('killer', level, seed, {
					attempt,
					givens: puzzle.givens.filter(Boolean).length,
					cages: puzzle.cages.length,
					nodes
				});
			}
			return puzzle;
		}
	}

	// Garantía final: si ninguna partición cierra con las pistas del nivel, se
	// añaden las mínimas para que la solución sea única.
	let repair = fallback;
	while (repair) {
		const { count, aborted } = countSolutions(repair, 2, nodeLimit);
		if (!aborted && count === 1) return repair;
		repair = addGiven(repair);
	}
	return fallback;
}
