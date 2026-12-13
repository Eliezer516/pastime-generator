// Generador de shikaku (también llamado Rectangles). La cuadrícula se divide
// en rectángulos; cada pista indica el área del rectángulo que la contiene y
// entre todos los rectángulos cubren la cuadrícula sin solaparse. Cada puzle se
// comprueba con un solucionador para que tenga una única solución; si una
// distribución deja varias soluciones, se parte un rectángulo en dos para
// añadir pistas hasta cerrarla.

import { random } from './wordsearch.js';

export const SHIKAKU_SIZES = [6, 8, 10, 12].map((size) => ({
	id: size,
	label: `${size} × ${size}`
}));

const MIN_SIZE = 6;
const MAX_SIZE = 12;
const MAX_ATTEMPTS = 16;
const MAX_SPLITS = 14;
const CLUE_TRIES = 6;
const NODE_LIMIT = 120000;
const TARGET_CLUES = { 6: 15, 8: 22, 10: 28, 12: 34 };

function hashSeed(seed) {
	let state = 2166136261;
	for (const char of String(seed)) {
		state ^= char.charCodeAt(0);
		state = Math.imul(state, 16777619);
	}
	return state >>> 0;
}

function normalizeSize(size) {
	const wanted = Math.round(Number(size));
	if (!Number.isFinite(wanted)) return 8;
	return Math.min(MAX_SIZE, Math.max(MIN_SIZE, wanted));
}

// Con tableros grandes se permiten rectángulos algo mayores para que no queden
// demasiadas pistas.
function maxAreaFor(size) {
	if (size <= 6) return 4;
	if (size <= 8) return 5;
	if (size <= 10) return 6;
	return 7;
}

// Divide la cuadrícula en rectángulos con cortes completos. Así todas las
// casillas quedan cubiertas y los rectángulos no se solapan.
function partition(size, rand) {
	const maxArea = maxAreaFor(size);
	const rects = [];
	const stack = [{ x: 0, y: 0, w: size, h: size }];

	while (stack.length) {
		const rect = stack.pop();
		const area = rect.w * rect.h;
		const canSplit = rect.w > 1 || rect.h > 1;
		const split = canSplit && (area > maxArea || (area >= 4 && rand() < 0.35));

		if (!split) {
			rects.push(rect);
			continue;
		}

		const vertical = rect.h === 1 ? true : rect.w === 1 ? false : rand() < 0.5;
		if (vertical) {
			const cut = 1 + Math.floor(rand() * (rect.w - 1));
			stack.push({ x: rect.x, y: rect.y, w: cut, h: rect.h });
			stack.push({ x: rect.x + cut, y: rect.y, w: rect.w - cut, h: rect.h });
		} else {
			const cut = 1 + Math.floor(rand() * (rect.h - 1));
			stack.push({ x: rect.x, y: rect.y, w: rect.w, h: cut });
			stack.push({ x: rect.x, y: rect.y + cut, w: rect.w, h: rect.h - cut });
		}
	}

	return rects;
}

function cellsOf(rect, size) {
	const cells = [];
	for (let row = 0; row < rect.h; row++) {
		for (let column = 0; column < rect.w; column++) {
			cells.push((rect.y + row) * size + rect.x + column);
		}
	}
	return cells;
}

function clueFor(rect, size, rand) {
	const area = rect.w * rect.h;
	const corners = [
		[rect.x, rect.y],
		[rect.x + rect.w - 1, rect.y],
		[rect.x, rect.y + rect.h - 1],
		[rect.x + rect.w - 1, rect.y + rect.h - 1]
	];
	const unique = [...new Map(corners.map(([x, y]) => [`${x},${y}`, { x, y }])).values()];
	const corner = unique[Math.floor(rand() * unique.length)];
	return { cell: corner.y * size + corner.x, value: area };
}

function buildPuzzle(size, rects, clues) {
	const rooms = rects.map((rect, index) => ({ cells: cellsOf(rect, size), clue: clues[index] }));
	const regionOf = Array(size * size).fill(-1);
	const clueAt = Array(size * size).fill(0);
	rooms.forEach((room, index) => {
		for (const cell of room.cells) regionOf[cell] = index;
		clueAt[room.clue.cell] = room.clue.value;
	});
	return { size, rooms, regionOf, clueAt, clues };
}

// Rectángulos candidatos para una pista: misma área, contienen la pista y no
// contienen ninguna otra.
function candidatesFor(size, clues) {
	const clueAt = Array(size * size).fill(0);
	for (const clue of clues) clueAt[clue.cell] = clue.value;

	const candidates = [];
	const cellOptions = Array.from({ length: size * size }, () => []);

	clues.forEach((clue, clueIndex) => {
		const row = Math.floor(clue.cell / size);
		const column = clue.cell % size;
		for (let height = 1; height <= size; height++) {
			if (clue.value % height !== 0) continue;
			const width = clue.value / height;
			if (width > size) continue;
			for (let top = Math.max(0, row - height + 1); top <= Math.min(row, size - height); top++) {
				for (
					let left = Math.max(0, column - width + 1);
					left <= Math.min(column, size - width);
					left++
				) {
					const cells = [];
					let foreign = false;
					for (let y = top; y < top + height && !foreign; y++) {
						for (let x = left; x < left + width; x++) {
							const cell = y * size + x;
							if (clueAt[cell] && cell !== clue.cell) {
								foreign = true;
								break;
							}
							cells.push(cell);
						}
					}
					if (foreign) continue;
					const index = candidates.length;
					candidates.push({ clue: clueIndex, cells });
					for (const cell of cells) cellOptions[cell].push(index);
				}
			}
		}
	});

	return { candidates, cellOptions };
}

function countSolutions(puzzle, limit = 2, maxNodes = NODE_LIMIT) {
	const { size, clues } = puzzle;
	const { candidates, cellOptions } = candidatesFor(size, clues);
	const covered = Array(size * size).fill(false);
	const chosen = [];
	let solutions = 0;
	let nodes = 0;
	let aborted = false;
	let firstSolution = null;

	const search = () => {
		if (aborted || solutions >= limit) return;
		if (++nodes > maxNodes) {
			aborted = true;
			return;
		}

		let bestCell = -1;
		let bestOptions = null;
		for (let cell = 0; cell < size * size; cell++) {
			if (covered[cell]) continue;
			const options = cellOptions[cell].filter((index) =>
				candidates[index].cells.every((current) => !covered[current])
			);
			if (!options.length) return;
			if (!bestOptions || options.length < bestOptions.length) {
				bestCell = cell;
				bestOptions = options;
				if (options.length === 1) break;
			}
		}

		if (bestCell === -1) {
			solutions++;
			if (!firstSolution) firstSolution = [...chosen];
			return;
		}

		for (const index of bestOptions) {
			const candidate = candidates[index];
			for (const cell of candidate.cells) covered[cell] = true;
			chosen.push(index);
			search();
			chosen.pop();
			for (const cell of candidate.cells) covered[cell] = false;
			if (aborted || solutions >= limit) return;
		}
	};

	search();
	return { count: solutions, aborted, nodes, solution: firstSolution };
}

export { countSolutions };

// Parte el rectángulo más grande en dos. La partición sigue cubriendo toda la
// cuadrícula y añade una pista más al puzle.
function splitLargest(rects, rand) {
	let target = -1;
	for (let index = 0; index < rects.length; index++) {
		const rect = rects[index];
		if (rect.w * rect.h < 2) continue;
		if (target === -1 || rect.w * rect.h > rects[target].w * rects[target].h) target = index;
	}
	if (target === -1) return null;

	const rect = rects[target];
	const vertical = rect.h === 1 ? true : rect.w === 1 ? false : rand() < 0.5;
	let first;
	let second;
	if (vertical) {
		const cut = 1 + Math.floor(rand() * (rect.w - 1));
		first = { x: rect.x, y: rect.y, w: cut, h: rect.h };
		second = { x: rect.x + cut, y: rect.y, w: rect.w - cut, h: rect.h };
	} else {
		const cut = 1 + Math.floor(rand() * (rect.h - 1));
		first = { x: rect.x, y: rect.y, w: rect.w, h: cut };
		second = { x: rect.x, y: rect.y + cut, w: rect.w, h: rect.h - cut };
	}

	const next = [...rects];
	next.splice(target, 1, first, second);
	return next;
}

function withClues(size, rects, rand) {
	return buildPuzzle(
		size,
		rects,
		rects.map((rect) => clueFor(rect, size, rand))
	);
}

export function makeShikaku(size = 8, seed = 1, options = {}) {
	const normalized = normalizeSize(size);
	const nodeLimit = options.nodeLimit ?? NODE_LIMIT;
	const rand = random(hashSeed(seed));
	const target = TARGET_CLUES[normalized] ?? 28;
	let best = null;

	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		let rects = partition(normalized, rand);
		let found = null;

		for (let step = 0; step <= MAX_SPLITS; step++) {
			for (let tryIndex = 0; tryIndex < CLUE_TRIES; tryIndex++) {
				const puzzle = withClues(normalized, rects, rand);
				const { count, aborted } = countSolutions(puzzle, 2, nodeLimit);
				if (!aborted && count === 1) {
					found = puzzle;
					break;
				}
			}
			if (found) break;
			const next = splitLargest(rects, rand);
			if (!next) break;
			rects = next;
		}

		if (found && (!best || found.clues.length < best.clues.length)) best = found;
		if (best && best.clues.length <= target) return best;
	}

	if (best) return best;

	// Garantía final: se sigue partiendo hasta que la solución sea única.
	let rects = partition(normalized, rand);
	let puzzle = withClues(normalized, rects, rand);
	while (true) {
		const { count, aborted } = countSolutions(puzzle, 2, nodeLimit);
		if (!aborted && count === 1) return puzzle;
		const next = splitLargest(rects, rand);
		if (!next) return puzzle;
		rects = next;
		puzzle = withClues(normalized, rects, rand);
	}
}
