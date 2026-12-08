<script>
	import { onMount } from 'svelte';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import SettingsPanel from '#lib/components/SettingsPanel.svelte';
	import PreviewPanel from '#lib/components/PreviewPanel.svelte';
	import { PAPERS } from '#lib/paper.js';
	import { PRESETS } from '#lib/ai.js';
	import { makeCrossword } from '#lib/crossword.js';
	import { makeSudoku, SUDOKU_LEVELS } from '#lib/sudoku.js';
	import { makeKakuro, KAKURO_SIZES } from '#lib/kakuro.js';
	import { autoSize, cleanWords, makePuzzle, splitWords, WORDS_PER_SHEET } from '#lib/wordsearch.js';
	import { MODES, defaultTitle } from '#lib/format.js';
	import { PER_SHEET_OPTIONS, pageLayout } from '#lib/layout.js';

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
	let kakuroSize = $state(10);
	let puzzleCount = $state(1);
	let perSheet = $state(1);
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
	const sheetCount = $derived(Math.min(12, Math.max(1, Math.round(Number(puzzleCount) || 1))));
	const puzzleTotal = $derived(sheetCount * perSheet);
	const layout = $derived(pageLayout(perSheet));
	const sudokuLevelLabel = $derived(
		SUDOKU_LEVELS.find((level) => level.id === sudokuLevel)?.label ?? 'Fácil'
	);
	const sudokuPuzzles = $derived(
		mode === 'sudoku' && ready
			? generateSudokus(puzzleTotal, sudokuLevel, seed)
			: []
	);
	const kakuroPuzzles = $derived(
		mode === 'kakuro' && ready
			? Array.from({ length: puzzleTotal }, (_, index) =>
					makeKakuro(kakuroSize, seed + index * 7919)
				)
			: []
	);
	const usableWords = $derived(words.slice(0, puzzleTotal * WORDS_PER_SHEET));
	const buckets = $derived(splitWords(usableWords, puzzleTotal));
	const autoGridSize = $derived(
		buckets.length ? Math.max(...buckets.map((bucket) => autoSize(bucket))) : 8
	);
	const effectiveSize = $derived(autoGrid ? autoGridSize : manualSize);
	const puzzles = $derived(
		(mode === 'sopa' || mode === 'crucigrama') && words.length >= puzzleTotal
			? buckets.map((bucket, index) =>
					mode === 'crucigrama'
						? makeCrossword(bucket, { size: autoSize(bucket), seed: seed + index * 7919 })
						: makePuzzle(bucket, { size: effectiveSize, difficulty, seed: seed + index * 7919 })
				)
			: null
	);
	const sheetPuzzles = $derived(
		mode === 'sudoku' ? sudokuPuzzles : mode === 'kakuro' ? kakuroPuzzles : puzzles
	);
	const printable = $derived(
		mode === 'sudoku'
			? sudokuPuzzles.length > 0
			: mode === 'kakuro'
				? kakuroPuzzles.length > 0
				: (puzzles?.some((puzzle) => puzzle.placed.length) ?? false)
	);
	const unplacedWords = $derived(
		puzzles ? [...new Set(puzzles.flatMap((puzzle) => puzzle.unplaced))] : []
	);
	const sheetWidth = $derived(Math.round(Math.min(680, Math.max(320, paper.w * 3.2))));
	const compactPaper = $derived(paper.w <= 110);
	const pageMargin = $derived(compactPaper ? 8 : 10);
	const innerWidth = $derived(paper.w - pageMargin * 2);
	const innerHeight = $derived(paper.h - pageMargin * 2);

	function wordReserve(wordCount) {
		const rows = Math.ceil(wordCount / 3);
		return rows * (compactPaper ? 5.2 : 6.4) + (compactPaper ? 20 : 26) + 6;
	}

	function round1(value) {
		return Math.round(value * 10) / 10;
	}

	const gridMax = $derived.by(() => {
		if (perSheet > 1) {
			const gap = compactPaper ? 3 : 4;
			const cellWidth = (innerWidth - gap * (layout.cols - 1)) / layout.cols;
			const cellHeight = (innerHeight - gap * (layout.rows - 1)) / layout.rows;
			const small = cellWidth < 128;
			if (mode === 'sudoku' || mode === 'kakuro') {
				return round1(Math.max(20, Math.min(cellWidth, cellHeight - (small ? 12 : 17))));
			}
			const wordColumns = small ? 2 : 3;
			const listLine = small ? 5.1 : 6.35;
			const maxWords = puzzles?.length ? Math.max(...puzzles.map((puzzle) => puzzle.placed.length)) : 0;
			const listRows = Math.ceil(Math.max(1, maxWords) / wordColumns);
			const hintReserve = mode === 'crucigrama' && withHint ? (small ? 4 : 5) : 0;
			const reserve = (small ? 19 : 23.2) + listRows * listLine + hintReserve;
			const aspect =
				mode === 'crucigrama' && puzzles?.length
					? Math.min(...puzzles.map((puzzle) => Math.min(1, puzzle.width / puzzle.height)))
					: 1;
			return round1(
				Math.max(20, Math.min(cellWidth, Math.max(0, cellHeight - reserve) * aspect))
			);
		}
		if (mode === 'sudoku' || mode === 'kakuro') {
			return round1(Math.min(innerWidth, innerHeight - (compactPaper ? 16 : 22)));
		}
		if (!puzzles?.length) {
			return round1(Math.min(innerWidth, innerHeight - wordReserve(0)));
		}
		const limit = Math.min(
			...puzzles.map((puzzle) => {
				const available = innerHeight - wordReserve(puzzle.placed.length);
				const aspect = mode === 'crucigrama' ? puzzle.width / puzzle.height : 1;
				return Math.min(innerWidth, available * aspect);
			})
		);
		return round1(Math.max(40, limit));
	});
	const crowdedPaper = $derived(
		compactPaper && puzzles ? puzzles.some((puzzle) => puzzle.placed.length > 24) : false
	);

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
				if (KAKURO_SIZES.some((size) => size.id === saved.kakuroSize)) {
					kakuroSize = saved.kakuroSize;
				}
				if (Number.isFinite(saved.puzzleCount)) {
					puzzleCount = Math.min(12, Math.max(1, Math.round(saved.puzzleCount)));
				}
				if (PER_SHEET_OPTIONS.includes(saved.perSheet)) perSheet = saved.perSheet;
				if (typeof saved.withAnswers === 'boolean') withAnswers = saved.withAnswers;
				if (typeof saved.withHint === 'boolean') withHint = saved.withHint;
				if (PRESETS.some((preset) => preset.id === saved.provider)) provider = saved.provider;
				if (typeof saved.baseUrl === 'string') baseUrl = saved.baseUrl;
				if (typeof saved.model === 'string') model = saved.model;
				if (typeof saved.theme === 'string') theme = saved.theme;
				if (Number.isFinite(saved.count)) count = saved.count;
			}
			apiKey = sessionStorage.getItem('sopa:key') ?? '';
		} catch {
			// Storage can be blocked (private mode); defaults still work.
		}
		ready = true;
	});

	$effect(() => {
		const style = document.createElement('style');
		style.textContent = `:root { --page-w: ${paper.w}mm; --page-h: ${paper.h}mm; --page-margin: ${pageMargin}mm; } @page { size: ${paper.w}mm ${paper.h}mm; margin: ${pageMargin}mm; }`;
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
					kakuroSize,
					puzzleCount,
					perSheet,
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
		if (title === previousDefault) title = defaultTitle(next);
	}

	function shuffle() {
		seed = Math.floor(Math.random() * 1e9);
	}

	function printPuzzle() {
		if (printable) window.print();
	}
</script>

<svelte:head>
	<title>Sopas de letras, crucigramas, sudokus y kakuros — generador para imprimir</title>
	<meta
		name="description"
		content="Genera sopas de letras, crucigramas, sudokus y kakuros con tus propias palabras o con IA. Elige A3, A4, A5, A6, Carta, Media carta, 1/4 de carta vertical o Legal e imprime con o sin soluciones."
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
			bind:kakuroSize
			bind:autoGrid
			bind:manualSize
			bind:puzzleCount
			bind:perSheet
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
			{words}
			{unplacedWords}
			{crowdedPaper}
			paperLabel={paper.label}
			onModeChange={changeMode}
		/>

		<PreviewPanel
			{paper}
			puzzles={sheetPuzzles}
			{title}
			{gridMax}
			compact={compactPaper || perSheet > 1}
			variant={mode}
			{withAnswers}
			{withHint}
			{puzzleTotal}
			{sheetWidth}
			{printable}
			{perSheet}
			{sudokuLevelLabel}
			{kakuroSize}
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
			grid-template-columns: 1fr;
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
