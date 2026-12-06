import { random } from './wordsearch.js';

const MIN_SIZE = 8;
const MAX_SIZE = 24;
const MAX_WORDS = 30;
const ATTEMPTS = 8;

function key(r, c) {
	return `${r},${c}`;
}

function unique(words) {
	const seen = new Set();
	return words.filter((word) => {
		if (seen.has(word) || word.length < 2) return false;
		seen.add(word);
		return true;
	});
}

function build(words, size, seed) {
	const rand = random(seed);
	const grid = new Map();
	const orientations = new Map();
	const placed = [];
	const bounds = { minR: size, maxR: -1, minC: size, maxC: -1 };
	let queue = [...words];

	const fits = (r, c) => r >= 0 && r < size && c >= 0 && c < size;

	function evaluate(word, r, c, dr, dc) {
		const orientation = dr === 0 ? 'h' : 'v';
		const perpR = dr === 0 ? 1 : 0;
		const perpC = dr === 0 ? 0 : 1;
		let overlap = 0;
		let fresh = 0;

		for (let i = 0; i < word.length; i++) {
			const rr = r + dr * i;
			const cc = c + dc * i;
			if (!fits(rr, cc)) return null;

			const current = grid.get(key(rr, cc));
			if (current) {
				if (current !== word[i]) return null;
				if (orientations.get(key(rr, cc))?.has(orientation)) return null;
				overlap++;
			} else {
				if (grid.has(key(rr - perpR, cc - perpC))) return null;
				if (grid.has(key(rr + perpR, cc + perpC))) return null;
				fresh++;
			}
		}

		if (!overlap || !fresh) return null;

		const beforeR = r - dr;
		const beforeC = c - dc;
		const afterR = r + dr * word.length;
		const afterC = c + dc * word.length;
		if (fits(beforeR, beforeC) && grid.has(key(beforeR, beforeC))) return null;
		if (fits(afterR, afterC) && grid.has(key(afterR, afterC))) return null;

		const endR = r + dr * (word.length - 1);
		const endC = c + dc * (word.length - 1);
		const minR = Math.min(bounds.minR, r, endR);
		const maxR = Math.max(bounds.maxR, r, endR);
		const minC = Math.min(bounds.minC, c, endC);
		const maxC = Math.max(bounds.maxC, c, endC);
		const area = (maxR - minR + 1) * (maxC - minC + 1);

		return { r, c, dr, dc, score: overlap * 1000 - area + rand() * 30 };
	}

	function findBest(word) {
		let best = null;
		for (const [cell, letter] of grid) {
			if (!word.includes(letter)) continue;
			const [r0, c0] = cell.split(',').map(Number);
			for (let i = 0; i < word.length; i++) {
				if (word[i] !== letter) continue;
				for (const [r, c, dr, dc] of [
					[r0, c0 - i, 0, 1],
					[r0 - i, c0, 1, 0]
				]) {
					const candidate = evaluate(word, r, c, dr, dc);
					if (candidate && (!best || candidate.score > best.score)) best = candidate;
				}
			}
		}
		return best;
	}

	function commit(word, candidate) {
		for (let i = 0; i < word.length; i++) {
			const rr = candidate.r + candidate.dr * i;
			const cc = candidate.c + candidate.dc * i;
			const cell = key(rr, cc);
			grid.set(cell, word[i]);
			if (!orientations.has(cell)) orientations.set(cell, new Set());
			orientations.get(cell).add(candidate.dr === 0 ? 'h' : 'v');
			bounds.minR = Math.min(bounds.minR, rr);
			bounds.maxR = Math.max(bounds.maxR, rr);
			bounds.minC = Math.min(bounds.minC, cc);
			bounds.maxC = Math.max(bounds.maxC, cc);
		}
		placed.push({ word, r: candidate.r, c: candidate.c, dr: candidate.dr, dc: candidate.dc });
	}

	const first = queue.shift();
	if (first) {
		commit(first, {
			r: Math.floor(size / 2),
			c: Math.floor((size - first.length) / 2),
			dr: 0,
			dc: 1
		});
	}

	for (let pass = 0; pass < 3 && queue.length; pass++) {
		const retry = [];
		for (const word of queue) {
			const best = findBest(word);
			if (best) commit(word, best);
			else retry.push(word);
		}
		if (retry.length === queue.length) {
			queue = retry;
			break;
		}
		queue = retry;
	}

	if (!placed.length) return { width: 0, height: 0, cells: [], placed: [], unplaced: queue };

	const width = bounds.maxC - bounds.minC + 1;
	const height = bounds.maxR - bounds.minR + 1;
	const cells = Array.from({ length: height }, () => Array(width).fill(''));
	const normalized = placed.map((placement) => {
		const startR = placement.r - bounds.minR;
		const startC = placement.c - bounds.minC;
		for (let i = 0; i < placement.word.length; i++) {
			cells[startR + placement.dr * i][startC + placement.dc * i] = placement.word[i];
		}
		return { ...placement, r: startR, c: startC };
	});

	return { width, height, cells, placed: normalized, unplaced: queue };
}

export function makeCrossword(words, { size = 15, seed = 1 } = {}) {
	size = Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(Number(size) || 15)));
	const list = unique(words).slice(0, MAX_WORDS);
	const tooLong = list.filter((word) => word.length > size);
	const candidates = list
		.filter((word) => word.length <= size)
		.sort((a, b) => b.length - a.length);

	let best = null;
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		const result = build(candidates, size, seed + attempt * 7919);
		const better =
			!best ||
			result.placed.length > best.placed.length ||
			(result.placed.length === best.placed.length &&
				result.width * result.height < best.width * best.height);
		if (better) best = result;
		if (!best.unplaced.length) break;
	}

	return { ...best, unplaced: [...tooLong, ...best.unplaced] };
}

export function crosswordNumbers(puzzle) {
	const numbers = puzzle.cells.map((row) => row.map(() => 0));
	const on = (r, c) =>
		r >= 0 && r < puzzle.height && c >= 0 && c < puzzle.width && Boolean(puzzle.cells[r][c]);
	let next = 0;

	for (let r = 0; r < puzzle.height; r++) {
		for (let c = 0; c < puzzle.width; c++) {
			if (!on(r, c)) continue;
			const across = !on(r, c - 1) && on(r, c + 1);
			const down = !on(r - 1, c) && on(r + 1, c);
			if (across || down) numbers[r][c] = ++next;
		}
	}

	return numbers;
}
