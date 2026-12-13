<script>
	import { onMount } from 'svelte';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import SettingsPanel from '#lib/components/SettingsPanel.svelte';
	import PreviewPanel from '#lib/components/PreviewPanel.svelte';
	import { PAPERS } from '#lib/paper.js';
	import { PRESETS } from '#lib/ai.js';
	import { makeCrossword } from '#lib/crossword.js';
	import { makeSudoku, SUDOKU_LEVELS } from '#lib/sudoku.js';
	import { makeKillerSudoku, KILLER_LEVELS } from '#lib/killer.js';
	import { makeKakuro, KAKURO_SIZES } from '#lib/kakuro.js';
	import { makeCalcudoku, CALCUDOKU_LEVELS, CALCUDOKU_SIZES } from '#lib/calcudoku.js';
	import { makeShikaku, SHIKAKU_SIZES } from '#lib/shikaku.js';
	import { makeMaze, MAZE_LEVELS, MAZE_SIZES } from '#lib/maze.js';
	import { makeMathCross, MATH_LEVELS } from '#lib/mathcross.js';
	import { autoSize, clampWordsPerPuzzle, cleanWords, makePuzzle, splitWords } from '#lib/wordsearch.js';
	import { BOOKLET_TITLE, MODES, defaultTitle } from '#lib/format.js';
	import { PER_SHEET_OPTIONS, pageLayout, showsCutGuides } from '#lib/layout.js';
	import { bookletKinds, wordPages } from '#lib/booklet.js';
	import { gridMaxFor, isCompactPaper } from '#lib/sizing.js';

	const DEFAULT_WORDS = [
		'SOL',
		'LUNA',
		'MAR',
		'CIELO',
		'NUBE',
		'ESTRELLA',
		'VIENTO',
		'TIERRA',
		'FUEGO',
		'RIO',
		'MONTAÑA',
		'BOSQUE'
	];

	let title = $state('Sopa de letras');
	let wordsText = $state(DEFAULT_WORDS.join('\n'));
	let mode = $state('sopa');
	let paperId = $state('a4');
	let autoGrid = $state(true);
	let manualSize = $state(15);
	let difficulty = $state('normal');
	let sudokuLevel = $state('easy');
	let killerLevel = $state('medio');
	let kakuroSize = $state(10);
	let calcudokuSize = $state(6);
	let calcudokuLevel = $state('medio');
	let shikakuSize = $state(8);
	let mazeSize = $state(12);
	let mazeLevel = $state('medio');
	let mathLevel = $state('medio');
	let puzzleCount = $state(1);
	let perSheet = $state(1);
	let margin = $state('auto');
	let booklet = $state(false);
	let guideHorizontal = $state(false);
	let guideVertical = $state(false);
	let withAnswers = $state(false);
	let withHint = $state(false);
	let seed = $state(1);

	let provider = $state('openai');
	let baseUrl = $state(PRESETS[0].url);
	let model = $state(PRESETS[0].model);
	let apiKey = $state('');
	let theme = $state('');
	let count = $state(12);

	let ready = $state(false);

	const words = $derived(cleanWords(wordsText));
	const paper = $derived(Object.hasOwn(PAPERS, paperId) ? PAPERS[paperId] : PAPERS.a4);
	const sheetCount = $derived.by(() => {
		const wanted = Number(puzzleCount);
		return Math.max(1, Math.round(Number.isFinite(wanted) ? wanted : 1));
	});
	const puzzleTotal = $derived(sheetCount * perSheet);
	const layout = $derived(pageLayout(perSheet));
	const cutGuides = $derived(showsCutGuides(perSheet));
	const sudokuLevelLabel = $derived(
		SUDOKU_LEVELS.find((level) => level.id === sudokuLevel)?.label ?? 'Fácil'
	);
	const killerLevelLabel = $derived(
		KILLER_LEVELS.find((level) => level.id === killerLevel)?.label ?? 'Medio'
	);
	const calcudokuLevelLabel = $derived(
		CALCUDOKU_LEVELS.find((level) => level.id === calcudokuLevel)?.label ?? 'Medio'
	);
	const mazeLevelLabel = $derived(
		MAZE_LEVELS.find((level) => level.id === mazeLevel)?.label ?? 'Medio'
	);
	const mathLevelLabel = $derived(
		MATH_LEVELS.find((level) => level.id === mathLevel)?.label ?? 'Medio'
	);
	const sudokuPuzzles = $derived(
		mode === 'sudoku' && !booklet && ready
			? generateSudokus(puzzleTotal, sudokuLevel, seed)
			: []
	);
	const killerPuzzles = $derived(
		mode === 'killer' && !booklet && ready
			? Array.from({ length: puzzleTotal }, (_, index) =>
					makeKillerSudoku(killerLevel, seed + index * 7919)
				)
			: []
	);
	const kakuroPuzzles = $derived(
		mode === 'kakuro' && !booklet && ready
			? Array.from({ length: puzzleTotal }, (_, index) =>
					makeKakuro(kakuroSize, seed + index * 7919)
				)
			: []
	);
	const calcudokuPuzzles = $derived(
		mode === 'calcudoku' && !booklet && ready
			? Array.from({ length: puzzleTotal }, (_, index) =>
					makeCalcudoku(calcudokuSize, calcudokuLevel, seed + index * 7919)
				)
			: []
	);
	const shikakuPuzzles = $derived(
		mode === 'shikaku' && !booklet && ready
			? Array.from({ length: puzzleTotal }, (_, index) =>
					makeShikaku(shikakuSize, seed + index * 7919)
				)
			: []
	);
	const mazePuzzles = $derived(
		mode === 'laberinto' && !booklet && ready
			? Array.from({ length: puzzleTotal }, (_, index) =>
					makeMaze(mazeSize, mazeLevel, seed + index * 7919)
				)
			: []
	);
	const mathPuzzles = $derived(
		mode === 'mathcross' && !booklet && ready
			? Array.from({ length: puzzleTotal }, (_, index) =>
					makeMathCross(mathLevel, seed + index * 7919)
				)
			: []
	);
	const bookletModes = $derived(booklet ? bookletKinds(mode, puzzleTotal) : []);
	const wordPageCount = $derived(booklet ? wordPages(bookletModes) : puzzleTotal);
	const perPuzzleWords = $derived(clampWordsPerPuzzle(count));
	const usableWords = $derived(words.slice(0, wordPageCount * perPuzzleWords));
	const buckets = $derived(splitWords(usableWords, wordPageCount));
	const autoGridSize = $derived(
		buckets.length ? Math.max(...buckets.map((bucket) => autoSize(bucket))) : 8
	);
	const effectiveSize = $derived(autoGrid ? autoGridSize : manualSize);
	const puzzles = $derived(
		!booklet && (mode === 'sopa' || mode === 'crucigrama') && words.length >= puzzleTotal
			? buckets.map((bucket, index) =>
					mode === 'crucigrama'
						? makeCrossword(bucket, { size: autoSize(bucket), seed: seed + index * 7919 })
						: makePuzzle(bucket, { size: effectiveSize, difficulty, seed: seed + index * 7919 })
				)
			: null
	);
	const bookletEntries = $derived.by(() => {
		if (!booklet || !ready || words.length < wordPageCount) return [];
		let wordIndex = 0;
		return bookletModes.map((kind, index) => {
			const puzzleSeed = seed + index * 7919;
			if (kind === 'sudoku') return { variant: kind, puzzle: makeSudoku(sudokuLevel) };
			if (kind === 'killer') {
				return { variant: kind, puzzle: makeKillerSudoku(killerLevel, puzzleSeed) };
			}
			if (kind === 'kakuro') return { variant: kind, puzzle: makeKakuro(kakuroSize, puzzleSeed) };
			if (kind === 'calcudoku') {
				return {
					variant: kind,
					puzzle: makeCalcudoku(calcudokuSize, calcudokuLevel, puzzleSeed)
				};
			}
			if (kind === 'shikaku') {
				return { variant: kind, puzzle: makeShikaku(shikakuSize, puzzleSeed) };
			}
			if (kind === 'laberinto') {
				return { variant: kind, puzzle: makeMaze(mazeSize, mazeLevel, puzzleSeed) };
			}
			if (kind === 'mathcross') {
				return { variant: kind, puzzle: makeMathCross(mathLevel, puzzleSeed) };
			}
			const bucket = buckets[wordIndex++] ?? [];
			if (kind === 'crucigrama') {
				return {
					variant: kind,
					puzzle: makeCrossword(bucket, { size: autoSize(bucket), seed: puzzleSeed })
				};
			}
			return {
				variant: kind,
				puzzle: makePuzzle(bucket, { size: effectiveSize, difficulty, seed: puzzleSeed })
			};
		});
	});
	const sheetPuzzles = $derived(
		mode === 'sudoku'
			? sudokuPuzzles
			: mode === 'killer'
				? killerPuzzles
				: mode === 'kakuro'
					? kakuroPuzzles
					: mode === 'calcudoku'
						? calcudokuPuzzles
						: mode === 'shikaku'
							? shikakuPuzzles
							: mode === 'laberinto'
								? mazePuzzles
								: mode === 'mathcross'
									? mathPuzzles
									: puzzles
	);
	const printable = $derived.by(() => {
		if (booklet) {
			return (
				bookletEntries.length === puzzleTotal &&
				bookletEntries.every(
					(entry) =>
						entry.variant === 'sudoku' ||
						entry.variant === 'killer' ||
						entry.variant === 'kakuro' ||
						entry.variant === 'calcudoku' ||
						entry.variant === 'shikaku' ||
						entry.variant === 'laberinto' ||
						entry.variant === 'mathcross' ||
						entry.puzzle.placed.length > 0
				)
			);
		}
		if (mode === 'sudoku') return sudokuPuzzles.length > 0;
		if (mode === 'killer') return killerPuzzles.length > 0;
		if (mode === 'kakuro') return kakuroPuzzles.length > 0;
		if (mode === 'calcudoku') return calcudokuPuzzles.length > 0;
		if (mode === 'shikaku') return shikakuPuzzles.length > 0;
		if (mode === 'laberinto') return mazePuzzles.length > 0;
		if (mode === 'mathcross') return mathPuzzles.length > 0;
		return puzzles?.some((puzzle) => puzzle.placed.length) ?? false;
	});
	const unplacedWords = $derived(
		booklet
			? [...new Set(bookletEntries.flatMap((entry) => entry.puzzle.unplaced ?? []))]
			: puzzles
				? [...new Set(puzzles.flatMap((puzzle) => puzzle.unplaced))]
				: []
	);
	const sheetWidth = $derived(Math.round(Math.min(680, Math.max(320, paper.w * 3.2))));
	const compactPaper = $derived(isCompactPaper(paper));
	const puzzleMargin = $derived(margin === 'auto' ? null : Number(margin));
	const gridMax = $derived(
		gridMaxFor({ mode, puzzles: sheetPuzzles ?? [], perSheet, paper, withHint, margin: puzzleMargin })
	);
	const crowdedPaper = $derived(
		compactPaper &&
			(booklet
				? bookletEntries.some((entry) => (entry.puzzle.placed?.length ?? 0) > 24)
				: puzzles
					? puzzles.some((puzzle) => puzzle.placed.length > 24)
					: false)
	);
	const previewPages = $derived.by(() => {
		if (booklet) {
			const groups = [];
			for (let index = 0; index < bookletEntries.length; index += layout.count) {
				groups.push(
					bookletEntries.slice(index, index + layout.count).map((entry) => ({
						variant: entry.variant,
						puzzle: entry.puzzle,
						gridMax: gridMaxFor({
							mode: entry.variant,
							puzzles: [entry.puzzle],
							perSheet: layout.count,
							paper,
							withHint,
							margin: puzzleMargin
						}),
						hint:
							entry.variant === 'crucigrama' && withHint
								? (entry.puzzle.placed[0] ?? null)
								: null
					}))
				);
			}
			return groups;
		}
		const list = sheetPuzzles;
		if (!list?.length) return [];
		const groups = [];
		for (let index = 0; index < list.length; index += layout.count) {
			groups.push(
				list.slice(index, index + layout.count).map((puzzle) => ({
					variant: mode,
					puzzle,
					// El crucigrama matemático es rectangular: cada puzle se ajusta
					// a su propia proporción para que uno muy alto no encoja el resto.
					gridMax:
						mode === 'mathcross'
							? gridMaxFor({
									mode,
									puzzles: [puzzle],
									perSheet: layout.count,
									paper,
									withHint,
									margin: puzzleMargin
								})
							: gridMax,
					hint: mode === 'crucigrama' && withHint ? (puzzle.placed[0] ?? null) : null
				}))
			);
		}
		return groups;
	});

	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem('sopa') ?? 'null');
			if (saved && typeof saved === 'object') {
				if (typeof saved.title === 'string') title = saved.title;
				if (typeof saved.wordsText === 'string') wordsText = saved.wordsText;
				if (MODES.includes(saved.mode)) mode = saved.mode;
				if (typeof saved.paperId === 'string' && Object.hasOwn(PAPERS, saved.paperId)) {
					paperId = saved.paperId;
				}
				if (typeof saved.autoGrid === 'boolean') autoGrid = saved.autoGrid;
				if (Number.isFinite(saved.manualSize)) {
					manualSize = Math.min(24, Math.max(8, saved.manualSize));
				}
				if (['facil', 'normal', 'dificil'].includes(saved.difficulty)) {
					difficulty = saved.difficulty;
				}
				if (SUDOKU_LEVELS.some((level) => level.id === saved.sudokuLevel)) {
					sudokuLevel = saved.sudokuLevel;
				}
				if (KILLER_LEVELS.some((level) => level.id === saved.killerLevel)) {
					killerLevel = saved.killerLevel;
				}
				if (KAKURO_SIZES.some((size) => size.id === saved.kakuroSize)) {
					kakuroSize = saved.kakuroSize;
				}
				if (CALCUDOKU_SIZES.some((size) => size.id === saved.calcudokuSize)) {
					calcudokuSize = saved.calcudokuSize;
				}
				if (CALCUDOKU_LEVELS.some((level) => level.id === saved.calcudokuLevel)) {
					calcudokuLevel = saved.calcudokuLevel;
				}
				if (SHIKAKU_SIZES.some((size) => size.id === saved.shikakuSize)) {
					shikakuSize = saved.shikakuSize;
				}
				if (MAZE_SIZES.some((size) => size.id === saved.mazeSize)) {
					mazeSize = saved.mazeSize;
				}
				if (MAZE_LEVELS.some((level) => level.id === saved.mazeLevel)) {
					mazeLevel = saved.mazeLevel;
				}
				if (MATH_LEVELS.some((level) => level.id === saved.mathLevel)) {
					mathLevel = saved.mathLevel;
				}
				if (Number.isFinite(saved.puzzleCount)) {
					puzzleCount = Math.max(1, Math.round(saved.puzzleCount));
				}
				if (PER_SHEET_OPTIONS.includes(saved.perSheet)) perSheet = saved.perSheet;
				if (typeof saved.margin === 'string') {
					const numeric = Number(saved.margin);
					if (saved.margin === 'auto' || (Number.isFinite(numeric) && numeric >= 0 && numeric <= 40)) {
						margin = saved.margin;
					}
				}
				if (typeof saved.booklet === 'boolean') booklet = saved.booklet;
				if (typeof saved.guideHorizontal === 'boolean') guideHorizontal = saved.guideHorizontal;
				if (typeof saved.guideVertical === 'boolean') guideVertical = saved.guideVertical;
				if (booklet && title === 'Folleto de puzles') title = BOOKLET_TITLE;
				if (typeof saved.withAnswers === 'boolean') withAnswers = saved.withAnswers;
				if (typeof saved.withHint === 'boolean') withHint = saved.withHint;
				if (PRESETS.some((preset) => preset.id === saved.provider)) provider = saved.provider;
				if (typeof saved.baseUrl === 'string') baseUrl = saved.baseUrl;
				if (typeof saved.model === 'string') model = saved.model;
				if (typeof saved.theme === 'string') theme = saved.theme;
				if (Number.isFinite(saved.count)) count = clampWordsPerPuzzle(saved.count);
			}
			apiKey = sessionStorage.getItem('sopa:key') ?? '';
		} catch {
			// Storage can be blocked (private mode); defaults still work.
		}
		ready = true;
	});

	$effect(() => {
		const style = document.createElement('style');
		style.textContent = `:root { --page-w: ${paper.w}mm; --page-h: ${paper.h}mm; } @page { size: ${paper.w}mm ${paper.h}mm; margin: 0; }`;
		document.head.append(style);
		return () => style.remove();
	});

	$effect(() => {
		if (!ready) return;
		try {
			localStorage.setItem(
				'sopa',
				JSON.stringify({
					title,
					wordsText,
					mode,
					paperId,
					autoGrid,
					manualSize,
					difficulty,
					sudokuLevel,
					killerLevel,
					kakuroSize,
					calcudokuSize,
					calcudokuLevel,
					shikakuSize,
					mazeSize,
					mazeLevel,
					mathLevel,
					puzzleCount,
					perSheet,
					margin,
					booklet,
					guideHorizontal,
					guideVertical,
					withAnswers,
					withHint,
					provider,
					baseUrl,
					model,
					theme,
					count
				})
			);
			sessionStorage.setItem('sopa:key', apiKey);
		} catch {
			// Persistence is a convenience, never a requirement.
		}
	});

	function generateSudokus(total, level, _seed) {
		// Leer la semilla aquí hace que «Otra combinación» genere sudokus nuevos.
		return Array.from({ length: total }, () => makeSudoku(level));
	}

	function changeMode(next) {
		if (next === mode) return;
		const previousDefault = defaultTitle(mode);
		mode = next;
		if (!booklet && title === previousDefault) title = defaultTitle(next);
	}

	function shuffle() {
		seed = Math.floor(Math.random() * 1e9);
	}

	function printPuzzle() {
		if (printable) window.print();
	}
</script>

<svelte:head>
	<title>Sopas de letras, crucigramas, sudokus, killer sudokus, kakuros, calcudokus, shikakus, laberintos y crucigramas matemáticos — generador para imprimir</title>
	<meta
		name="description"
		content="Genera sopas de letras, crucigramas, sudokus, killer sudokus, kakuros, calcudokus, shikakus, laberintos y crucigramas matemáticos con tus propias palabras o con IA. Elige A3, A4, A5, A6, Carta, Media carta, 1/4 de carta vertical o Legal, crea hojas variadas e imprime con o sin soluciones."
	/>
</svelte:head>

<div class="app">
	<AppHeader {printable} onPrint={printPuzzle} />

	<main class="app-body">
		<SettingsPanel
			bind:title
			bind:mode
			bind:paperId
			bind:difficulty
			bind:sudokuLevel
			bind:killerLevel
			bind:kakuroSize
			bind:calcudokuSize
			bind:calcudokuLevel
			bind:shikakuSize
			bind:mazeSize
			bind:mazeLevel
			bind:mathLevel
			bind:autoGrid
			bind:manualSize
			bind:puzzleCount
			bind:perSheet
			bind:margin
			bind:booklet
			bind:guideHorizontal
			bind:guideVertical
			bind:withAnswers
			bind:withHint
			bind:wordsText
			bind:provider
			bind:baseUrl
			bind:model
			bind:apiKey
			bind:theme
			bind:count
			{effectiveSize}
			{puzzleTotal}
			{sheetCount}
			wordPuzzleCount={wordPageCount}
			{words}
			{unplacedWords}
			{crowdedPaper}
			paperLabel={paper.label}
			onModeChange={changeMode}
		/>

		<PreviewPanel
			{paper}
			pages={previewPages}
			{title}
			compact={compactPaper || perSheet > 1}
			variant={mode}
			{withAnswers}
			{puzzleTotal}
			{sheetWidth}
			{puzzleMargin}
			{printable}
			{booklet}
			guideHorizontal={cutGuides && guideHorizontal}
			guideVertical={cutGuides && guideVertical}
			wordPuzzleCount={wordPageCount}
			{sudokuLevelLabel}
			{killerLevelLabel}
			{kakuroSize}
			{calcudokuSize}
			{calcudokuLevelLabel}
			{shikakuSize}
			{mazeSize}
			{mazeLevelLabel}
			{mathLevelLabel}
			onShuffle={shuffle}
		/>
	</main>
</div>

<style>
	.app {
		min-height: 100vh;
	}
	.app-body {
		display: grid;
		grid-template-columns: 360px minmax(0, 1fr);
		gap: 40px;
		align-items: start;
		max-width: 1240px;
		margin: 0 auto;
		padding: 32px 40px 64px;
	}
	@media (max-width: 980px) {
		.app-body {
			grid-template-columns: minmax(0, 1fr);
			gap: 28px;
			padding: 20px;
		}
	}
	@media print {
		.app-body {
			display: block;
			max-width: none;
			margin: 0;
			padding: 0;
		}
	}
</style>
