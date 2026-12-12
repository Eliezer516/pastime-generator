// Generador de crucigramas matemáticos: ecuaciones de dos operandos
// (a op b = resultado) colocadas como palabras de un crucigrama. Las
// ecuaciones se cruzan únicamente en casillas numéricas y cada puzle se
// comprueba para que las casillas ocultas tengan una única solución.

import { random } from './wordsearch.js';

export const MATH_LEVELS = [
	{
		id: 'principiante',
		label: 'Principiante',
		size: 9,
		equations: 4,
		minEquations: 3,
		max: 20,
		ops: ['+', '-'],
		minGivens: 2
	},
	{
		id: 'facil',
		label: 'Fácil',
		size: 11,
		equations: 6,
		minEquations: 5,
		max: 50,
		ops: ['+', '-', '×'],
		minGivens: 1
	},
	{
		id: 'medio',
		label: 'Medio',
		size: 13,
		equations: 8,
		minEquations: 6,
		max: 99,
		ops: ['+', '-', '×', '÷'],
		minGivens: 1
	},
	{
		id: 'dificil',
		label: 'Difícil',
		size: 15,
		equations: 11,
		minEquations: 8,
		max: 99,
		ops: ['+', '-', '×', '÷'],
		minGivens: 1
	}
];

const MAX_NODES = 120000;
const DIRECTIONS = {
	h: { dr: 0, dc: 1 },
	v: { dr: 1, dc: 0 }
};

function levelConfig(level) {
	return MATH_LEVELS.find((item) => item.id === level) ?? MATH_LEVELS[2];
}

function hashSeed(seed) {
	let state = 2166136261;
	for (const char of String(seed)) {
		state ^= char.charCodeAt(0);
		state = Math.imul(state, 16777619);
	}
	return state >>> 0;
}

function randomInt(rand, min, max) {
	return min + Math.floor(rand() * (max - min + 1));
}

function pick(rand, list) {
	return list[Math.floor(rand() * list.length)];
}

function shuffle(list, rand) {
	for (let index = list.length - 1; index > 0; index--) {
		const swap = Math.floor(rand() * (index + 1));
		[list[index], list[swap]] = [list[swap], list[index]];
	}
	return list;
}

function divisors(value) {
	const list = [];
	for (let divisor = 1; divisor <= value; divisor++) {
		if (value % divisor === 0) list.push(divisor);
	}
	return list;
}

function key(row, column) {
	return `${row},${column}`;
}

function randomEquation(max, ops, rand) {
	for (let attempt = 0; attempt < 80; attempt++) {
		const op = pick(rand, ops);
		if (op === '+') {
			const a = randomInt(rand, 1, max - 1);
			const b = randomInt(rand, 1, max - a);
			if (b >= 1) return { a, b, result: a + b, op };
		} else if (op === '-') {
			const a = randomInt(rand, 2, max);
			const b = randomInt(rand, 1, a - 1);
			if (b >= 1) return { a, b, result: a - b, op };
		} else if (op === '×') {
			const a = randomInt(rand, 1, max);
			const limit = Math.floor(max / a);
			if (limit >= 1) {
				const b = randomInt(rand, 1, limit);
				return { a, b, result: a * b, op };
			}
		} else {
			const b = randomInt(rand, 1, max);
			const limit = Math.floor(max / b);
			const result = randomInt(rand, 1, limit);
			return { a: b * result, b, result, op };
		}
	}
	return { a: 1, b: 1, result: 2, op: '+' };
}

// Construye una ecuación válida con `value` en la posición indicada:
// 0 = primer operando, 2 = segundo operando, 4 = resultado.
function equationWithValue(value, position, max, ops, rand) {
	for (const op of shuffle([...ops], rand)) {
		if (position === 0) {
			if (op === '+') {
				if (value < max) {
					const b = randomInt(rand, 1, max - value);
					return { a: value, b, result: value + b, op };
				}
			} else if (op === '-') {
				if (value > 1) {
					const b = randomInt(rand, 1, value - 1);
					return { a: value, b, result: value - b, op };
				}
			} else if (op === '×') {
				const limit = Math.floor(max / value);
				if (limit >= 1) {
					const b = randomInt(rand, 1, limit);
					return { a: value, b, result: value * b, op };
				}
			} else {
				const options = divisors(value);
				if (options.length) {
					const b = pick(rand, options);
					return { a: value, b, result: value / b, op };
				}
			}
		} else if (position === 2) {
			if (op === '+') {
				if (value < max) {
					const a = randomInt(rand, 1, max - value);
					return { a, b: value, result: a + value, op };
				}
			} else if (op === '-') {
				if (value < max) {
					const a = randomInt(rand, value + 1, max);
					return { a, b: value, result: a - value, op };
				}
			} else if (op === '×') {
				const limit = Math.floor(max / value);
				if (limit >= 1) {
					const a = randomInt(rand, 1, limit);
					return { a, b: value, result: a * value, op };
				}
			} else {
				const limit = Math.floor(max / value);
				if (limit >= 1) {
					const result = randomInt(rand, 1, limit);
					return { a: value * result, b: value, result, op };
				}
			}
		} else {
			if (op === '+') {
				if (value > 1) {
					const a = randomInt(rand, 1, value - 1);
					return { a, b: value - a, result: value, op };
				}
			} else if (op === '-') {
				if (value < max) {
					const a = randomInt(rand, value + 1, max);
					return { a, b: a - value, result: value, op };
				}
			} else if (op === '×') {
				const options = divisors(value);
				if (options.length) {
					const a = pick(rand, options);
					return { a, b: value / a, result: value, op };
				}
			} else {
				const limit = Math.floor(max / value);
				if (limit >= 1) {
					const b = randomInt(rand, 1, limit);
					return { a: value * b, b, result: value, op };
				}
			}
		}
	}
	return null;
}

function operation(op, a, b) {
	if (op === '+') return a + b;
	if (op === '-') return a - b;
	if (op === '×') return a * b;
	if (op === '÷') return a % b === 0 ? a / b : null;
	return null;
}

function validNumber(value, max) {
	return Number.isInteger(value) && value >= 1 && value <= max;
}

function addEquationToGrid(grid, dirs, equation, startRow, startColumn, direction, crossIndex) {
	const { dr, dc } = DIRECTIONS[direction];
	const positions = [];
	for (let offset = 0; offset < 5; offset++) {
		positions.push({ row: startRow + dr * offset, column: startColumn + dc * offset });
	}

	const values = [equation.a, equation.b, equation.result];
	for (let offset = 0; offset < 5; offset++) {
		if (offset === crossIndex) continue;
		const { row, column } = positions[offset];
		let cell;
		if (offset === 1) cell = { type: 'operator', value: equation.op, given: true };
		else if (offset === 3) cell = { type: 'equals', value: '=', given: true };
		else {
			const value = values[offset === 0 ? 0 : offset === 2 ? 1 : 2];
			cell = { type: 'number', value, given: true };
		}
		grid[row][column] = cell;
		if (cell.type === 'number') dirs.set(key(row, column), new Set([direction]));
	}

	// La casilla compartida ya existía; solo se añade la nueva dirección.
	if (crossIndex >= 0) {
		const crossing = positions[crossIndex];
		const crossingKey = key(crossing.row, crossing.column);
		if (!dirs.has(crossingKey)) dirs.set(crossingKey, new Set());
		dirs.get(crossingKey).add(direction);
	}

	return {
		op: equation.op,
		a: positions[0],
		b: positions[2],
		result: positions[4]
	};
}

function canPlace(grid, size, startRow, startColumn, direction, crossIndex, cross) {
	const { dr, dc } = DIRECTIONS[direction];
	const positions = [];
	for (let offset = 0; offset < 5; offset++) {
		const row = startRow + dr * offset;
		const column = startColumn + dc * offset;
		if (row < 0 || column < 0 || row >= size || column >= size) return false;
		positions.push({ row, column });
		if (offset === crossIndex) {
			const cell = grid[row][column];
			if (!cell || cell.type !== 'number') return false;
			if (row !== cross.row || column !== cross.column) return false;
		} else if (grid[row][column]) {
			return false;
		}
	}

	const before = {
		row: positions[0].row - dr,
		column: positions[0].column - dc
	};
	const after = {
		row: positions[4].row + dr,
		column: positions[4].column + dc
	};
	if (
		before.row >= 0 &&
		before.column >= 0 &&
		before.row < size &&
		before.column < size &&
		grid[before.row][before.column]
	) {
		return false;
	}
	if (
		after.row >= 0 &&
		after.column >= 0 &&
		after.row < size &&
		after.column < size &&
		grid[after.row][after.column]
	) {
		return false;
	}

	for (let offset = 0; offset < 5; offset++) {
		if (offset === crossIndex) continue;
		const { row, column } = positions[offset];
		const neighbors =
			direction === 'h'
				? [
						{ row: row - 1, column },
						{ row: row + 1, column }
					]
				: [
						{ row, column: column - 1 },
						{ row, column: column + 1 }
					];
		for (const neighbor of neighbors) {
			if (
				neighbor.row >= 0 &&
				neighbor.column >= 0 &&
				neighbor.row < size &&
				neighbor.column < size &&
				grid[neighbor.row][neighbor.column]
			) {
				return false;
			}
		}
	}

	return true;
}

function buildLayout(level, rand) {
	const { size, max, ops, equations: target } = level;
	const grid = Array.from({ length: size }, () => Array(size).fill(null));
	const dirs = new Map();
	const crossed = new Set();
	const equations = [];

	// Primera ecuación.
	const first = randomEquation(max, ops, rand);
	const firstDirection = rand() < 0.5 ? 'h' : 'v';
	const firstRow =
		firstDirection === 'h' ? randomInt(rand, 0, size - 1) : randomInt(rand, 0, size - 5);
	const firstColumn =
		firstDirection === 'h' ? randomInt(rand, 0, size - 5) : randomInt(rand, 0, size - 1);
	equations.push(
		addEquationToGrid(grid, dirs, first, firstRow, firstColumn, firstDirection, -1)
	);

	let attempts = 0;
	while (equations.length < target && attempts < target * 60) {
		attempts++;
		const eligible = [];
		for (let row = 0; row < size; row++) {
			for (let column = 0; column < size; column++) {
				const cell = grid[row][column];
				if (!cell || cell.type !== 'number') continue;
				const cellKey = key(row, column);
				if (crossed.has(cellKey)) continue;
				const cellDirs = dirs.get(cellKey);
				if (!cellDirs || cellDirs.size !== 1) continue;
				eligible.push({
					row,
					column,
					value: cell.value,
					direction: [...cellDirs][0]
				});
			}
		}
		if (!eligible.length) break;
		shuffle(eligible, rand);

		let placed = false;
		for (const candidate of eligible) {
			const direction = candidate.direction === 'h' ? 'v' : 'h';
			for (const crossIndex of shuffle([0, 2, 4], rand)) {
				const equation = equationWithValue(candidate.value, crossIndex, max, ops, rand);
				if (!equation) continue;
				const dr = direction === 'v' ? crossIndex : 0;
				const dc = direction === 'h' ? crossIndex : 0;
				const startRow = candidate.row - dr;
				const startColumn = candidate.column - dc;
				if (
					!canPlace(grid, size, startRow, startColumn, direction, crossIndex, candidate)
				) {
					continue;
				}
				equations.push(
					addEquationToGrid(
						grid,
						dirs,
						equation,
						startRow,
						startColumn,
						direction,
						crossIndex
					)
				);
				crossed.add(key(candidate.row, candidate.column));
				placed = true;
				break;
			}
			if (placed) break;
		}
		if (!placed) break;
	}

	return { grid, equations };
}

function cropLayout(layout, level) {
	let minRow = Infinity;
	let maxRow = -1;
	let minColumn = Infinity;
	let maxColumn = -1;
	for (let row = 0; row < layout.grid.length; row++) {
		for (let column = 0; column < layout.grid[row].length; column++) {
			if (!layout.grid[row][column]) continue;
			minRow = Math.min(minRow, row);
			maxRow = Math.max(maxRow, row);
			minColumn = Math.min(minColumn, column);
			maxColumn = Math.max(maxColumn, column);
		}
	}

	const width = maxColumn - minColumn + 1;
	const height = maxRow - minRow + 1;
	const cells = Array.from({ length: height }, () => Array(width).fill(null));
	for (let row = 0; row < height; row++) {
		for (let column = 0; column < width; column++) {
			const cell = layout.grid[row + minRow][column + minColumn];
			if (cell) cells[row][column] = { ...cell };
		}
	}

	const equations = layout.equations.map((equation) => ({
		op: equation.op,
		a: { row: equation.a.row - minRow, column: equation.a.column - minColumn },
		b: { row: equation.b.row - minRow, column: equation.b.column - minColumn },
		result: {
			row: equation.result.row - minRow,
			column: equation.result.column - minColumn
		}
	}));

	return {
		width,
		height,
		cells,
		equations,
		max: level.max,
		level: level.id
	};
}

function cellKey(row, column) {
	return `${row},${column}`;
}

function blankPuzzle(puzzle, level, rand) {
	const numberCells = [];
	for (let row = 0; row < puzzle.height; row++) {
		for (let column = 0; column < puzzle.width; column++) {
			if (puzzle.cells[row][column]?.type === 'number') {
				numberCells.push({ row, column });
			}
		}
	}

	const equationCells = puzzle.equations.map((equation) => [
		cellKey(equation.a.row, equation.a.column),
		cellKey(equation.b.row, equation.b.column),
		cellKey(equation.result.row, equation.result.column)
	]);
	const cellEquations = new Map();
	equationCells.forEach((keys, index) => {
		for (const cell of keys) {
			if (!cellEquations.has(cell)) cellEquations.set(cell, []);
			cellEquations.get(cell).push(index);
		}
	});
	const givenCount = equationCells.map(() => 3);

	shuffle(numberCells, rand);
	for (const { row, column } of numberCells) {
		const cell = puzzle.cells[row][column];
		if (!cell.given) continue;
		const keys = cellEquations.get(cellKey(row, column)) ?? [];
		if (keys.some((index) => givenCount[index] <= level.minGivens)) continue;

		cell.given = false;
		for (const index of keys) givenCount[index]--;

		const result = countMathSolutions(puzzle, 2, MAX_NODES);
		if (!result.aborted && result.count === 1) continue;

		cell.given = true;
		for (const index of keys) givenCount[index]++;
	}
}

export function makeMathCross(levelId = 'medio', seed = 1) {
	const level = levelConfig(levelId);
	const rand = random(hashSeed(seed));
	let best = null;
	let bestScore = -Infinity;

	// Se prueban varias disposiciones y se prefiere la más cuadrada con más
	// ecuaciones: así las cuadrículas estrechas y muy altas no encogen en la
	// hoja (una de 5 × 13 ocupa poco ancho y el texto queda diminuto).
	for (let attempt = 0; attempt < 10; attempt++) {
		const candidate = cropLayout(buildLayout(level, rand), level);
		const shortSide = Math.min(candidate.width, candidate.height);
		const longSide = Math.max(candidate.width, candidate.height);
		const squareness = shortSide / longSide;
		const score = candidate.equations.length * 100 + squareness;
		if (score > bestScore) {
			best = candidate;
			bestScore = score;
		}
		if (candidate.equations.length >= level.equations && squareness >= 0.9) break;
	}

	blankPuzzle(best, level, rand);
	return best;
}

// Cuenta soluciones (hasta `limit`) rellenando las casillas ocultas.
export function countMathSolutions(puzzle, limit = 2, maxNodes = MAX_NODES) {
	const { width, height, cells, equations, max } = puzzle;
	const ids = Array.from({ length: height }, () => Array(width).fill(-1));
	const values = [];
	const coords = [];

	for (let row = 0; row < height; row++) {
		for (let column = 0; column < width; column++) {
			const cell = cells[row][column];
			if (!cell || cell.type !== 'number') continue;
			ids[row][column] = values.length;
			coords.push({ row, column });
			values.push(cell.given ? cell.value : 0);
		}
	}

	const list = equations.map((equation) => ({
		op: equation.op,
		a: ids[equation.a.row][equation.a.column],
		b: ids[equation.b.row][equation.b.column],
		c: ids[equation.result.row][equation.result.column]
	}));

	const trail = [];
	let solutions = 0;
	let nodes = 0;
	let aborted = false;

	const setValue = (id, value) => {
		if (values[id]) return values[id] === value;
		values[id] = value;
		trail.push(id);
		return true;
	};

	const undo = (mark) => {
		while (trail.length > mark) values[trail.pop()] = 0;
	};

	const validEquation = (a, b, c, op) => {
		if (!validNumber(a, max) || !validNumber(b, max) || !validNumber(c, max)) return false;
		const result = operation(op, a, b);
		return result !== null && result === c && validNumber(result, max);
	};

	const deriveA = (op, b, c) => {
		if (op === '+') return c - b;
		if (op === '-') return c + b;
		if (op === '×') return c % b === 0 ? c / b : null;
		return c * b;
	};

	const deriveB = (op, a, c) => {
		if (op === '+') return c - a;
		if (op === '-') return a - c;
		if (op === '×') return c % a === 0 ? c / a : null;
		return a % c === 0 ? a / c : null;
	};

	const deriveC = (op, a, b) => {
		if (op === '+') return a + b;
		if (op === '-') return a - b;
		if (op === '×') return a * b;
		return a % b === 0 ? a / b : null;
	};

	const propagate = () => {
		let changed = true;
		while (changed) {
			changed = false;
			for (const equation of list) {
				const a = values[equation.a];
				const b = values[equation.b];
				const c = values[equation.c];
				const known = (a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0);
				if (known === 3) {
					if (!validEquation(a, b, c, equation.op)) return false;
					continue;
				}
				if (known < 2) continue;

				let id;
				let value;
				if (!a) {
					id = equation.a;
					value = deriveA(equation.op, b, c);
				} else if (!b) {
					id = equation.b;
					value = deriveB(equation.op, a, c);
				} else {
					id = equation.c;
					value = deriveC(equation.op, a, b);
				}
				if (value === null || !validNumber(value, max)) return false;
				if (values[id]) {
					if (values[id] !== value) return false;
				} else {
					values[id] = value;
					trail.push(id);
					changed = true;
				}
			}
		}
		return true;
	};

	const candidatesFor = (id, equation) => {
		const candidates = [];
		const { op, a, b, c } = equation;
		for (let value = 1; value <= max; value++) {
			let ok = false;
			if (id === a) {
				if (values[b]) {
					const result = operation(op, value, values[b]);
					ok =
						result !== null &&
						validNumber(result, max) &&
						(!values[c] || values[c] === result);
				} else {
					const derived = deriveB(op, value, values[c]);
					ok = derived !== null && validNumber(derived, max);
				}
			} else if (id === b) {
				if (values[a]) {
					const result = operation(op, values[a], value);
					ok =
						result !== null &&
						validNumber(result, max) &&
						(!values[c] || values[c] === result);
				} else {
					const derived = deriveA(op, value, values[c]);
					ok = derived !== null && validNumber(derived, max);
				}
			} else if (values[a]) {
				const derived = deriveB(op, values[a], value);
				ok = derived !== null && validNumber(derived, max);
			} else {
				const derived = deriveA(op, values[b], value);
				ok = derived !== null && validNumber(derived, max);
			}
			if (ok) candidates.push(value);
		}
		return candidates;
	};

	const chooseBranch = () => {
		let best = null;
		for (const equation of list) {
			const known =
				(values[equation.a] ? 1 : 0) +
				(values[equation.b] ? 1 : 0) +
				(values[equation.c] ? 1 : 0);
			if (known !== 1) continue;

			const unknown = [equation.a, equation.b, equation.c].filter((id) => !values[id]);
			for (const id of unknown) {
				const candidates = candidatesFor(id, equation);
				if (!candidates.length) return { empty: true };
				if (!best || candidates.length < best.candidates.length) {
					best = { id, candidates };
				}
			}
		}
		return best;
	};

	const allAssigned = () => values.every((value) => value !== 0);

	const search = () => {
		if (aborted || solutions >= limit) return;
		if (++nodes > maxNodes) {
			aborted = true;
			return;
		}

		const mark = trail.length;
		if (!propagate()) {
			undo(mark);
			return;
		}
		if (allAssigned()) {
			solutions++;
			undo(mark);
			return;
		}

		const branch = chooseBranch();
		if (!branch) {
			// Algún componente no tiene ninguna casilla fija: hay más de una solución.
			solutions = Math.min(limit, solutions + 2);
			undo(mark);
			return;
		}
		if (branch.empty) {
			undo(mark);
			return;
		}

		for (const value of branch.candidates) {
			const branchMark = trail.length;
			setValue(branch.id, value);
			search();
			undo(branchMark);
			if (aborted || solutions >= limit) break;
		}
		undo(mark);
	};

	search();
	return { count: solutions, aborted };
}
