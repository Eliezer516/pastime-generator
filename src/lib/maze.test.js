import assert from 'node:assert/strict';
import test from 'node:test';
import { makeMaze, MAZE_LEVELS, MAZE_SIZES } from './maze.js';

const DIRECTIONS = [
	[-1, 0, 'up', 'down'],
	[1, 0, 'down', 'up'],
	[0, -1, 'left', 'right'],
	[0, 1, 'right', 'left']
];

function canMove(maze, row, col, dRow, dCol, wall, opposite) {
	const nextRow = row + dRow;
	const nextCol = col + dCol;
	if (nextRow < 0 || nextCol < 0 || nextRow >= maze.height || nextCol >= maze.width) return false;
	return !maze.walls[row][col][wall] && !maze.walls[nextRow][nextCol][opposite];
}

function reachableCells(maze) {
	const seen = new Set(['0,0']);
	const queue = [[0, 0]];
	while (queue.length) {
		const [row, col] = queue.shift();
		for (const [dRow, dCol, wall, opposite] of DIRECTIONS) {
			if (!canMove(maze, row, col, dRow, dCol, wall, opposite)) continue;
			const key = `${row + dRow},${col + dCol}`;
			if (seen.has(key)) continue;
			seen.add(key);
			queue.push([row + dRow, col + dCol]);
		}
	}
	return seen;
}

function deadEnds(maze) {
	let count = 0;
	for (const row of maze.walls) {
		for (const wall of row) {
			if (Object.values(wall).filter(Boolean).length === 3) count++;
		}
	}
	return count;
}

function assertPath(maze) {
	const { path } = maze;
	assert.deepEqual(path[0], maze.start);
	assert.deepEqual(path[path.length - 1], maze.goal);

	for (let index = 1; index < path.length; index++) {
		const previous = path[index - 1];
		const current = path[index];
		const dRow = current.row - previous.row;
		const dCol = current.column - previous.column;
		const step = DIRECTIONS.find(([r, c]) => r === dRow && c === dCol);
		assert.ok(step, `paso no adyacente entre ${JSON.stringify(previous)} y ${JSON.stringify(current)}`);
		assert.ok(
			canMove(maze, previous.row, previous.column, dRow, dCol, step[2], step[3]),
			`el camino cruza un muro en ${JSON.stringify(current)}`
		);
	}
}

test('genera un laberinto cuadrado con entrada y salida abiertas', () => {
	const maze = makeMaze(12, 'medio', 7);
	assert.equal(maze.width, 12);
	assert.equal(maze.height, 12);
	assert.equal(maze.walls.length, 12);
	assert.equal(maze.walls[0].length, 12);
	assert.equal(maze.level, 'medio');
	assert.deepEqual(maze.start, { row: 0, column: 0 });
	assert.deepEqual(maze.goal, { row: 11, column: 11 });
	assert.equal(maze.walls[0][0].up, false);
	assert.equal(maze.walls[11][11].down, false);
});

test('la misma semilla repite el laberinto y otra semilla lo cambia', () => {
	assert.deepEqual(makeMaze(12, 'medio', 42), makeMaze(12, 'medio', 42));
	assert.notDeepEqual(makeMaze(12, 'medio', 42).walls, makeMaze(12, 'medio', 43).walls);
});

test('todas las celdas son alcanzables desde la entrada', () => {
	const maze = makeMaze(15, 'medio', 123);
	assert.equal(reachableCells(maze).size, maze.width * maze.height);
});

test('la solución recorre pasillos desde la entrada hasta la salida', () => {
	assertPath(makeMaze(15, 'medio', 2024));
	assertPath(makeMaze(12, 'principiante', 2024));
	assertPath(makeMaze(12, 'dificil', 2024));
});

test('los niveles de dificultad reducen los callejones sin salida', () => {
	const counts = MAZE_LEVELS.map((level) => deadEnds(makeMaze(15, level.id, 123)));
	const easy = counts[MAZE_LEVELS.findIndex((level) => level.id === 'dificil')];
	assert.ok(counts[0] < easy, `principiante (${counts[0]}) debería tener menos que difícil (${easy})`);
	assert.ok(counts[1] < easy, `fácil (${counts[1]}) debería tener menos que difícil (${easy})`);
	for (let index = 1; index < counts.length; index++) {
		assert.ok(
			counts[index] >= counts[index - 1],
			`${MAZE_LEVELS[index - 1].label} (${counts[index - 1]}) no debería tener menos callejones que ${MAZE_LEVELS[index].label} (${counts[index]})`
		);
	}
});

test('los tamaños ofrecidos son válidos y la medida se limita', () => {
	for (const size of MAZE_SIZES) {
		const maze = makeMaze(size.id, 'medio', 5);
		assert.equal(maze.width, size.id);
		assert.equal(maze.height, size.id);
	}
	assert.equal(makeMaze(1, 'medio', 5).width, 4);
	assert.equal(makeMaze(999, 'medio', 5).width, 40);
});

test('los niveles ofrecidos tienen etiqueta y se usan todos', () => {
	assert.deepEqual(
		MAZE_LEVELS.map((level) => level.label),
		['Principiante', 'Fácil', 'Medio', 'Difícil']
	);
	for (const level of MAZE_LEVELS) {
		assert.equal(makeMaze(10, level.id, 3).level, level.id);
	}
});
