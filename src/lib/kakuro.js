// Generador de kakuros basado en el algoritmo de
// https://github.com/44100hertz/kakuro (kakuro.js), adaptado para imprimir.

export const KAKURO_SIZES = Array.from({ length: 9 }, (_, index) => {
	const size = index + 4;
	return { id: size, label: `${size} × ${size}` };
});

const DENSITY = 0.3;
const MAX_ATTEMPTS = 200;

function mulberry32(seed) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function randomBoard(width, height, density, random) {
	const rows = height + 2;
	const cols = width + 2;
	const board = Array.from({ length: rows }, (_, row) =>
		Array.from({ length: cols }, (_, col) =>
			row === 0 || col === 0 || row === rows - 1 || col === cols - 1
				? { type: 'hint', border: true }
				: { type: 'num' }
		)
	);

	const isHint = (row, col) =>
		Boolean(board[row]?.[col] && board[row]?.[col].type === 'hint');
	const isValid = (row, col) =>
		[
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		].every(
			([dRow, dCol]) =>
				isHint(row + dRow, col + dCol) || !isHint(row + dRow * 2, col + dCol * 2)
		);

	const target = Math.round(density * width * height);
	const maxTries = width * height * 50;
	for (let placed = 0, tries = 0; placed < target; ) {
		if (++tries > maxTries) throw new Error('demasiadas pistas');
		const row = 1 + Math.floor(random() * height);
		const col = 1 + Math.floor(random() * width);
		if (!isHint(row, col) && isValid(row, col)) {
			board[row][col].type = 'hint';
			placed++;
		}
	}
	return board;
}

function numGroup(board, row, col, dRow, dCol) {
	let length = 0;
	let nextRow = row + dRow;
	let nextCol = col + dCol;
	while (board[nextRow]?.[nextCol]?.type === 'num') {
		length++;
		nextRow += dRow;
		nextCol += dCol;
	}
	return { length, endRow: nextRow, endCol: nextCol };
}

function fixBoard(board, random) {
	const directions = [
		[0, 1],
		[1, 0]
	];
	let fixed;
	let guard = 0;
	do {
		if (++guard > 50) throw new Error('tablero inestable');
		fixed = false;
		board.forEach((row, y) =>
			row.forEach((cell, x) => {
				if (cell.type !== 'hint') return;
				for (const [dRow, dCol] of directions) {
					const { length, endRow, endCol } = numGroup(board, y, x, dRow, dCol);
					const end = board[endRow]?.[endCol];
					if (length === 1) {
						fixed = true;
						if (!end || end.border || (random() < 0.5 && !cell.border)) {
							cell.type = 'num';
						} else {
							end.type = 'num';
						}
					} else if (length > 9) {
						const pick = (a, b) => Math.floor(a + (b - a) * random());
						const row = pick(y + dRow, endRow);
						const col = pick(x + dCol, endCol);
						board[row][col].type = 'hint';
					}
				}
			})
		);
	} while (fixed);

	// Continuidad: todas las casillas numéricas deben estar conectadas.
	let total = 0;
	let start = null;
	board.forEach((row, y) =>
		row.forEach((cell, x) => {
			if (cell.type === 'num') {
				total++;
				start ??= [y, x];
			}
		})
	);
	if (!total) throw new Error('no hay casillas');

	const seen = board.map((row) => row.map(() => false));
	let reached = 0;
	const stack = [start];
	while (stack.length) {
		const [y, x] = stack.pop();
		const cell = board[y]?.[x];
		if (!cell || cell.type !== 'num' || seen[y][x]) continue;
		seen[y][x] = true;
		reached++;
		stack.push([y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]);
	}
	if (reached !== total) throw new Error('tablero no continuo');
}

function numberBoard(board, random) {
	board.forEach((row, y) =>
		row.forEach((cell, x) => {
			if (cell.type !== 'num') return;
			const rowSeen = new Set();
			const colSeen = new Set();
			for (let i = x - 1; i >= 0 && board[y][i].type === 'num'; i--) rowSeen.add(board[y][i].value);
			for (let i = y - 1; i >= 0 && board[i][x].type === 'num'; i--) colSeen.add(board[i][x].value);
			const choices = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
				(value) => !rowSeen.has(value) && !colSeen.has(value)
			);
			if (!choices.length) throw new Error('colisión de números');
			cell.value = choices[Math.floor(random() * choices.length)];
		})
	);

	board.forEach((row, y) =>
		row.forEach((cell, x) => {
			if (cell.type !== 'hint') return;
			const down = numGroup(board, y, x, 1, 0);
			let total = 0;
			for (let i = 1; i <= down.length; i++) total += board[y + i][x].value;
			cell.hintV = total;

			const across = numGroup(board, y, x, 0, 1);
			total = 0;
			for (let i = 1; i <= across.length; i++) total += board[y][x + i].value;
			cell.hintH = total;
		})
	);
}

function buildBoard(width, height, random, density) {
	const board = randomBoard(width, height, density, random);
	fixBoard(board, random);
	numberBoard(board, random);
	return board;
}

export function makeKakuro(size = 10, seed = 1, density = DENSITY) {
	const width = Math.min(12, Math.max(4, Math.round(Number(size) || 10)));
	const height = width;
	let lastError;
	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		try {
			const board = buildBoard(width, height, mulberry32(seed + attempt * 104729), density);
			// El marco inferior y derecho solo separa tiradas: no lleva pistas.
			const trimmed = board.slice(0, height + 1).map((row) => row.slice(0, width + 1));
			return {
				width: width + 1,
				height: height + 1,
				board: trimmed,
				solution: trimmed.map((row) =>
					row.map((cell) => (cell.type === 'num' ? String(cell.value) : ''))
				)
			};
		} catch (error) {
			lastError = error;
		}
	}
	throw new Error(`No se pudo generar el kakuro: ${lastError?.message ?? 'error desconocido'}`);
}

export function kakuroRuns(board) {
	// Devuelve la longitud máxima de una tirada horizontal o vertical.
	let max = 0;
	board.forEach((row, y) =>
		row.forEach((cell, x) => {
			if (cell.type !== 'hint') return;
			const across = numGroup(board, y, x, 0, 1);
			const down = numGroup(board, y, x, 1, 0);
			max = Math.max(max, across.length, down.length);
		})
	);
	return max;
}
