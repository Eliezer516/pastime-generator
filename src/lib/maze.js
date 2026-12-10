// Generador de laberintos basado en maze-generation:
// https://github.com/JRIngram/maze-gen
// La entrada queda arriba a la izquierda y la salida abajo a la derecha.

import generateMaze from 'maze-generation';

export const MAZE_SIZES = [
	{ id: 8, label: '8 × 8' },
	{ id: 10, label: '10 × 10' },
	{ id: 12, label: '12 × 12' },
	{ id: 15, label: '15 × 15' },
	{ id: 20, label: '20 × 20' }
];

// La dificultad abre una parte de los callejones sin salida para crear
// bucles. Cuanto más se abre, más fácil resulta orientarse.
export const MAZE_LEVELS = [
	{ id: 'principiante', label: 'Principiante', braid: 0.65 },
	{ id: 'facil', label: 'Fácil', braid: 0.4 },
	{ id: 'medio', label: 'Medio', braid: 0.18 },
	{ id: 'dificil', label: 'Difícil', braid: 0 }
];

const DIRECTIONS = [
	{ wall: 'up', opposite: 'down', dRow: -1, dCol: 0 },
	{ wall: 'down', opposite: 'up', dRow: 1, dCol: 0 },
	{ wall: 'left', opposite: 'right', dRow: 0, dCol: -1 },
	{ wall: 'right', opposite: 'left', dRow: 0, dCol: 1 }
];

const MIN_SIZE = 4;
const MAX_SIZE = 40;

function mazeSize(value) {
	const size = Math.round(Number(value));
	if (!Number.isFinite(size)) return 12;
	return Math.min(MAX_SIZE, Math.max(MIN_SIZE, size));
}

function levelBraid(level) {
	return MAZE_LEVELS.find((item) => item.id === level)?.braid ?? 0.18;
}

function seededRandom(seed) {
	let state = 2166136261;
	for (const char of String(seed)) {
		state ^= char.charCodeAt(0);
		state = Math.imul(state, 16777619);
	}
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function wallCount(wall) {
	return Object.values(wall).filter(Boolean).length;
}

function braid(walls, ratio, random) {
	if (ratio <= 0) return;
	const height = walls.length;
	const width = walls[0].length;
	const deadEnds = [];

	for (let row = 0; row < height; row++) {
		for (let col = 0; col < width; col++) {
			if (wallCount(walls[row][col]) === 3) deadEnds.push({ row, col });
		}
	}

	for (let index = deadEnds.length - 1; index > 0; index--) {
		const swap = Math.floor(random() * (index + 1));
		[deadEnds[index], deadEnds[swap]] = [deadEnds[swap], deadEnds[index]];
	}

	const target = Math.round(deadEnds.length * ratio);
	let opened = 0;

	for (const { row, col } of deadEnds) {
		if (opened >= target) break;
		// Otro callejón pudo quedar conectado al abrir uno vecino.
		if (wallCount(walls[row][col]) !== 3) continue;

		const options = [];
		for (const direction of DIRECTIONS) {
			if (!walls[row][col][direction.wall]) continue;
			const nextRow = row + direction.dRow;
			const nextCol = col + direction.dCol;
			if (nextRow < 0 || nextCol < 0 || nextRow >= height || nextCol >= width) continue;
			options.push({ ...direction, nextRow, nextCol });
		}
		if (!options.length) continue;

		const pick = options[Math.floor(random() * options.length)];
		walls[row][col][pick.wall] = false;
		walls[pick.nextRow][pick.nextCol][pick.opposite] = false;
		opened++;
	}
}

function findPath(walls, start, goal) {
	const height = walls.length;
	const width = walls[0].length;
	const key = (row, column) => `${row},${column}`;
	const queue = [start];
	const previous = new Map();
	const seen = new Set([key(start.row, start.column)]);

	for (let head = 0; head < queue.length; head++) {
		const { row, column } = queue[head];
		if (row === goal.row && column === goal.column) break;

		for (const direction of DIRECTIONS) {
			if (walls[row][column][direction.wall]) continue;
			const nextRow = row + direction.dRow;
			const nextCol = column + direction.dCol;
			if (nextRow < 0 || nextCol < 0 || nextRow >= height || nextCol >= width) continue;
			const nextKey = key(nextRow, nextCol);
			if (seen.has(nextKey)) continue;
			seen.add(nextKey);
			previous.set(nextKey, { row, column });
			queue.push({ row: nextRow, column: nextCol });
		}
	}

	const path = [];
	let current = { row: goal.row, column: goal.column };
	while (current) {
		path.push(current);
		if (current.row === start.row && current.column === start.column) break;
		current = previous.get(key(current.row, current.column));
	}
	return path.reverse();
}

export function makeMaze(cellSize = 12, level = 'medio', seed = 1) {
	const size = mazeSize(cellSize);
	const maze = generateMaze({ width: size, height: size, seed: String(seed) });

	// Copiamos solo los muros para no depender de las clases de la librería.
	const walls = maze.cells.map((row) => row.map((cell) => ({ ...cell.walls })));
	braid(walls, levelBraid(level), seededRandom(`${seed}:${level}`));

	// Abrimos la entrada y la salida en el borde de la cuadrícula.
	walls[0][0].up = false;
	walls[size - 1][size - 1].down = false;

	const start = { row: 0, column: 0 };
	const goal = { row: size - 1, column: size - 1 };
	const path = findPath(walls, start, goal);

	return { width: size, height: size, walls, start, goal, level, path };
}
