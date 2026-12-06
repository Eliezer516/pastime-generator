<script>
	import Grid from './Grid.svelte';
	import CrosswordGrid from './CrosswordGrid.svelte';
	import { answerCells } from '#lib/wordsearch.js';

	let {
		title = 'Sopa de letras',
		puzzle,
		solutions = false,
		gridMax = 160,
		compact = false,
		label = '',
		variant = 'sopa',
		hint = null
	} = $props();

	const words = $derived(
		[...puzzle.placed].map((placement) => placement.word).sort((a, b) => a.localeCompare(b, 'es'))
	);
	const solved = $derived(solutions && variant === 'sopa' ? answerCells(puzzle) : null);
</script>

<article class="sheet" class:compact style="--grid-max: {gridMax}mm">
	<header class="head">
		{#if label}<p class="kicker">{label}</p>{/if}
		<h2 class="title">{title || (variant === 'crucigrama' ? 'Crucigrama' : 'Sopa de letras')}</h2>
	</header>

	{#if variant === 'crucigrama'}
		<CrosswordGrid {puzzle} {solutions} {hint} {gridMax} />
		{#if hint && !solutions}
			<p class="hint">Pista: una palabra ya está escrita.</p>
		{/if}
	{:else}
		<Grid grid={puzzle.grid} size={puzzle.size} answers={solved} dim={solutions} />
	{/if}

	<ul class="words" aria-label={variant === 'crucigrama' ? 'Palabras del crucigrama' : 'Palabras para buscar'}>
		{#each words as word}<li>{word}</li>{/each}
	</ul>
</article>

<style>
	.sheet {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: 5%;
		width: 100%;
		max-width: var(--sheet-width, 520px);
		padding: 6%;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 2px;
		font-size: 15px;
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
	.hint {
		margin: 0;
		text-align: center;
		font-size: 12px;
		color: var(--ink-56);
	}
	.words {
		margin: 0 auto;
		padding: 0;
		width: 100%;
		max-width: var(--grid-max, 160mm);
		list-style: none;
		column-count: 2;
		column-gap: 20px;
		font-size: 0.9em;
		line-height: 1.75;
		overflow-wrap: break-word;
	}
	@container (min-width: 380px) {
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
			gap: 6mm;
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
			width: min(100%, 160mm);
			margin-inline: auto;
			column-count: 3;
			column-gap: 6mm;
			font-size: 10pt;
			line-height: 1.8;
		}
		.sheet.compact {
			gap: 4mm;
		}
		.sheet.compact .title {
			font-size: 15pt;
		}
		.sheet.compact .kicker {
			font-size: 7.5pt;
		}
		.sheet.compact .words {
			width: 100%;
			column-count: 3;
			column-gap: 4mm;
			font-size: 9pt;
			line-height: 1.6;
		}
	}
</style>
