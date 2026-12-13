<script>
	import Grid from './Grid.svelte';
	import CrosswordGrid from './CrosswordGrid.svelte';
	import SudokuGrid from './SudokuGrid.svelte';
	import KillerGrid from './KillerGrid.svelte';
	import KakuroGrid from './KakuroGrid.svelte';
	import CalcudokuGrid from './CalcudokuGrid.svelte';
	import ShikakuGrid from './ShikakuGrid.svelte';
	import MazeGrid from './MazeGrid.svelte';
	import MathCrossGrid from './MathCrossGrid.svelte';
	import { answerCells } from '#lib/wordsearch.js';

	let {
		title = '',
		puzzle,
		solutions = false,
		gridMax = 160,
		compact = false,
		label = '',
		variant = 'sopa',
		hint = null
	} = $props();

	const words = $derived(
		variant === 'sopa' || variant === 'crucigrama'
			? [...puzzle.placed].map((placement) => placement.word).sort((a, b) => a.localeCompare(b, 'es'))
			: []
	);
	const solved = $derived(solutions && variant === 'sopa' ? answerCells(puzzle) : null);
</script>

<article
	class="sheet"
	class:compact
	class:mathcross-sheet={variant === 'mathcross'}
	style="--grid-max: calc({gridMax}mm * var(--grid-scale, 1))"
>
	{#if label || title}
		<header class="head">
			{#if label}<p class="kicker">{label}</p>{/if}
			{#if title}<h2 class="title">{title}</h2>{/if}
		</header>
	{/if}

	<div class="board">
		{#if variant === 'sudoku'}
			<SudokuGrid puzzle={puzzle.puzzle} solution={puzzle.solution} {solutions} {gridMax} />
		{:else if variant === 'killer'}
			<KillerGrid {puzzle} {solutions} {gridMax} />
		{:else if variant === 'kakuro'}
			<KakuroGrid {puzzle} {solutions} {gridMax} />
		{:else if variant === 'calcudoku'}
			<CalcudokuGrid {puzzle} {solutions} {gridMax} />
		{:else if variant === 'shikaku'}
			<ShikakuGrid {puzzle} {solutions} {gridMax} />
		{:else if variant === 'laberinto'}
			<MazeGrid {puzzle} {solutions} {gridMax} />
		{:else if variant === 'mathcross'}
			<MathCrossGrid {puzzle} {solutions} {gridMax} />
		{:else if variant === 'crucigrama'}
			<CrosswordGrid {puzzle} {solutions} {hint} {gridMax} />
		{:else}
			<Grid grid={puzzle.grid} size={puzzle.size} answers={solved} dim={solutions} />
		{/if}

		{#if variant === 'sopa' || variant === 'crucigrama'}
			<ul
				class="words"
				aria-label={variant === 'crucigrama' ? 'Palabras del crucigrama' : 'Palabras para buscar'}
			>
				{#each words as word}<li>{word}</li>{/each}
			</ul>
		{/if}
	</div>
</article>

<style>
	.sheet {
		display: block;
		width: 100%;
		padding: 0;
		background: none;
		border: 0;
		font-size: 15px;
	}
	.sheet > * + * {
		margin-top: 5%;
	}
	.board {
		container-type: inline-size;
		width: min(100%, max(var(--grid-max, 0mm), calc(76mm * var(--grid-scale, 1))));
		margin-inline: auto;
	}
	.board > * + * {
		margin-top: 5%;
	}
	@media screen {
		/* En la vista previa, el crucigrama matemático ocupa el alto libre de
		   la hoja para que la cuadrícula nunca desborde en vertical. */
		.sheet.mathcross-sheet {
			display: flex;
			flex-direction: column;
			height: 100%;
			min-height: 0;
		}
		.sheet.mathcross-sheet .board {
			container-type: size;
			display: flex;
			flex: 1;
			align-items: center;
			justify-content: center;
			width: 100%;
			min-height: 0;
		}
	}
	.head {
		text-align: center;
	}
	.kicker {
		margin: 0 0 4px;
		font-size: 11px;
		font-weight: 500;
		letter-spacing: 0.02em;
		color: var(--ink-56);
	}
	.title {
		margin: 0;
		font-size: 1.35em;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.15;
	}
	.sheet.compact .title {
		font-size: 1em;
		line-height: 1.1;
	}
	.hint {
		margin: 0;
		text-align: center;
		font-size: 12px;
		color: var(--ink-56);
	}
	.words {
		margin: 0;
		padding: 0;
		list-style: none;
		column-count: 2;
		column-gap: 20px;
		font-size: 0.9em;
		line-height: 1.75;
		overflow-wrap: break-word;
	}
	.sheet.compact .words {
		column-gap: 12px;
		font-size: 0.8em;
		line-height: 1.75;
	}
	/* En miniaturas muy estrechas (móvil), encoge el puzle completo para que
	   quepa en la celda sin recortar títulos ni listas de palabras. */
	@container (max-width: 120px) {
		.sheet.compact {
			zoom: 0.72;
		}
	}
	@container (min-width: 72mm) {
		.words {
			column-count: 3;
		}
	}
	@media print {
		.sheet {
			max-width: none;
			width: 100%;
			padding: 0;
			border: 0;
			border-radius: 0;
			font-size: 10pt;
		}
		.sheet > * + * {
			margin-top: 6mm;
		}
		.board > * + * {
			margin-top: 6mm;
		}
		.title {
			font-size: 18pt;
		}
		.kicker {
			font-size: 8pt;
		}
		.hint {
			font-size: 8pt;
		}
		.words {
			column-count: 2;
			column-gap: 4mm;
			font-size: 10pt;
			line-height: 1.8;
		}
		@container (min-width: 72mm) {
			.words {
				column-count: 3;
			}
		}
		.sheet.compact > * + * {
			margin-top: 4mm;
		}
		.sheet.compact .board > * + * {
			margin-top: 4mm;
		}
		.sheet.compact .title {
			font-size: 12pt;
		}
		.sheet.compact .kicker {
			font-size: 7.5pt;
		}
		.sheet.compact .words {
			column-count: 2;
			column-gap: 3mm;
			font-size: 9pt;
			line-height: 1.6;
		}
		@container (min-width: 72mm) {
			.sheet.compact .words {
				column-count: 3;
			}
		}
	}
</style>
