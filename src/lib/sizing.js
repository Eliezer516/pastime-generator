import { pageLayout } from './layout.js';

export function isCompactPaper(paper) {
	return paper.w <= 110;
}

// Margen alrededor de cada puzle, no del papel. Se limita en papeles pequeños
// para que la celda del puzle conserve algo de espacio útil.
export function puzzleMarginFor(paper, margin, perSheet = 1) {
	const layout = pageLayout(perSheet);
	const requested = Number.isFinite(margin) ? margin : isCompactPaper(paper) ? 8 : 10;
	const clamped = Math.min(40, Math.max(0, requested));
	const cellWidth = paper.w / layout.cols;
	const cellHeight = paper.h / layout.rows;
	const maxByCell = Math.min(cellWidth, cellHeight) * 0.25;
	return round1(Math.min(clamped, Math.max(0, maxByCell)));
}

function round1(value) {
	return Math.round(value * 10) / 10;
}

function wordReserve(wordCount, compactPaper) {
	const rows = Math.ceil(wordCount / 3);
	return rows * (compactPaper ? 5.2 : 6.4) + (compactPaper ? 20 : 26) + 6;
}

// Calcula el ancho máximo de una cuadrícula para una celda de la hoja. El
// margen se resta alrededor de cada puzle, también cuando hay varios por hoja.
// En las hojas variadas se llama una vez por tipo de puzle para que todas las
// páginas de ese tipo compartan el mismo tamaño.
export function gridMaxFor({
	mode = 'sopa',
	puzzles = [],
	perSheet = 1,
	paper,
	withHint = false,
	margin = null
}) {
	const layout = pageLayout(perSheet);
	const compactPaper = isCompactPaper(paper);
	const marginMm = puzzleMarginFor(paper, margin, perSheet);
	const list = Array.isArray(puzzles) ? puzzles : [];

	if (perSheet > 1) {
		const cellWidth = paper.w / layout.cols - marginMm * 2;
		const cellHeight = paper.h / layout.rows - marginMm * 2;
		const small = cellWidth < 128;
		if (
			mode === 'sudoku' ||
			mode === 'killer' ||
			mode === 'kakuro' ||
			mode === 'calcudoku' ||
			mode === 'shikaku' ||
			mode === 'laberinto'
		) {
			return round1(Math.max(0, Math.min(cellWidth, cellHeight - (small ? 12 : 17))));
		}
		if (mode === 'mathcross') {
			// Las cuadrículas matemáticas son rectangulares: se limita el ancho
			// para que la altura quepa en la celda de la hoja.
			const aspect = list.length
				? Math.min(...list.map((puzzle) => puzzle.width / puzzle.height))
				: 1;
			return round1(
				Math.max(0, Math.min(cellWidth, Math.max(0, cellHeight - (small ? 10 : 14)) * aspect))
			);
		}
		const wordColumns = small ? 2 : 3;
		const listLine = small ? 5.1 : 6.35;
		const maxWords = list.length
			? Math.max(...list.map((puzzle) => puzzle.placed?.length ?? 0))
			: 0;
		const listRows = Math.ceil(Math.max(1, maxWords) / wordColumns);
		const hintReserve = mode === 'crucigrama' && withHint ? (small ? 4 : 5) : 0;
		// En cuatro puzles por hoja las celdas son muy bajas: se deja algo más
		// de margen para el título de dos líneas de los papeles pequeños.
		const titleReserve = small && perSheet === 4 ? 25.5 : small ? 19 : 23.2;
		const reserve = titleReserve + listRows * listLine + hintReserve;
		const aspect =
			mode === 'crucigrama' && list.length
				? Math.min(...list.map((puzzle) => Math.min(1, puzzle.width / puzzle.height)))
				: 1;
		return round1(
			Math.max(0, Math.min(cellWidth, Math.max(0, cellHeight - reserve) * aspect))
		);
	}

	const innerWidth = paper.w - marginMm * 2;
	const innerHeight = paper.h - marginMm * 2;

	if (
		mode === 'sudoku' ||
		mode === 'killer' ||
		mode === 'kakuro' ||
		mode === 'calcudoku' ||
		mode === 'shikaku' ||
		mode === 'laberinto'
	) {
		return round1(Math.min(innerWidth, innerHeight - (compactPaper ? 16 : 22)));
	}
	if (mode === 'mathcross') {
		const aspect = list.length
			? Math.min(...list.map((puzzle) => puzzle.width / puzzle.height))
			: 1;
		return round1(
			Math.max(
				0,
				Math.min(innerWidth, Math.max(0, innerHeight - (compactPaper ? 18 : 26)) * aspect)
			)
		);
	}
	if (!list.length) {
		return round1(Math.min(innerWidth, innerHeight - wordReserve(0, compactPaper)));
	}
	const limit = Math.min(
		...list.map((puzzle) => {
			const available = innerHeight - wordReserve(puzzle.placed?.length ?? 0, compactPaper);
			const aspect = mode === 'crucigrama' ? puzzle.width / puzzle.height : 1;
			return Math.min(innerWidth, available * aspect);
		})
	);
	return round1(Math.max(0, limit));
}
