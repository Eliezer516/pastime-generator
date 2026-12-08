<script>
	import Sheet from './Sheet.svelte';
	import { mm, plural, puzzleNoun, puzzleNounPlural } from '#lib/format.js';
	import { pageLayout } from '#lib/layout.js';

	let {
		paper,
		pages,
		title,
		compact,
		variant,
		withAnswers,
		puzzleTotal,
		sheetWidth,
		printable,
		booklet = false,
		wordPuzzleCount = 0,
		sudokuLevelLabel,
		kakuroSize,
		onShuffle
	} = $props();

	const perSheet = $derived(pages.length ? pages[0].length : 1);

	const wordEntries = $derived(
		pages.flat().filter((entry) => entry.variant === 'sopa' || entry.variant === 'crucigrama')
	);

	const perSheetWords = $derived.by(() => {
		if (!wordEntries.length) return '';
		const counts = wordEntries.map((entry) => entry.puzzle.placed.length);
		const min = Math.min(...counts);
		const max = Math.max(...counts);
		if (wordEntries.length === 1) return plural(counts[0], 'palabra', 'palabras');
		return min === max
			? `${plural(min, 'palabra', 'palabras')} por ${puzzleNoun(variant)}`
			: `${min}–${max} palabras por ${puzzleNoun(variant)}`;
	});

	function solutionsGridMax(gridMax) {
		// «Soluciones» añade una línea a la cabecera; se reduce un poco la
		// cuadrícula para que cada hoja de soluciones siga cabiendo en una página.
		return Math.max(12, gridMax - 4);
	}
</script>

<section class="preview-wrap" aria-label="Vista previa">
	<div class="preview-head">
		<div>
			<h2>Vista previa</h2>
			<p class="meta">
				{paper.label} · {mm(paper.w)} × {mm(paper.h)} mm
				{#if pages.length}
					{#if booklet}
						· {plural(pages.length, 'hoja', 'hojas')} · puzles variados
					{:else}
						· {plural(puzzleTotal, puzzleNoun(variant), puzzleNounPlural(variant))}
						{#if perSheet > 1}· {perSheet} por hoja{/if}
						{#if variant === 'sudoku'}
							· {sudokuLevelLabel}
						{:else if variant === 'kakuro'}
							· {kakuroSize} × {kakuroSize}
						{:else}
							· {perSheetWords}
						{/if}
					{/if}
				{/if}
			</p>
		</div>
		<button class="btn outline" onclick={onShuffle} disabled={!printable}>Otra combinación</button>
	</div>

	<div class="preview">
		{#if pages.length}
			<div
				class="sheets"
				style="--sheet-width: {sheetWidth}px; --paper-ratio: {paper.w} / {paper.h}"
			>
				{#each pages as page, pageIndex (pageIndex)}
					{@const layout = pageLayout(page.length)}
					<div class="sheet-page">
						<div class="page-grid" style="--cols: {layout.cols}; --rows: {layout.rows}">
							{#each page as item, index (index)}
								<div class="sheet-cell">
									<Sheet
										{title}
										puzzle={item.puzzle}
										gridMax={item.gridMax}
										{compact}
										variant={item.variant}
										hint={item.hint}
									/>
								</div>
							{/each}
						</div>
					</div>
				{/each}
				{#if withAnswers}
					{#each pages as page, pageIndex (pageIndex)}
						{@const layout = pageLayout(page.length)}
						<div class="sheet-page">
							<div class="page-grid" style="--cols: {layout.cols}; --rows: {layout.rows}">
								{#each page as item, index (index)}
									<div class="sheet-cell">
										<Sheet
											{title}
											puzzle={item.puzzle}
											gridMax={solutionsGridMax(item.gridMax)}
											{compact}
											variant={item.variant}
											solutions
											label="Soluciones"
										/>
									</div>
								{/each}
							</div>
						</div>
					{/each}
				{/if}
			</div>
		{:else}
			<p class="empty">
				{#if booklet}
					{#if wordPuzzleCount > 0}
						El folleto necesita al menos
						{plural(wordPuzzleCount, 'palabra', 'palabras')} para las páginas de sopas y
						crucigramas. Añade más o reduce las hojas.
					{:else}
						Preparando el folleto…
					{/if}
				{:else if variant === 'sudoku'}
					Preparando sudokus…
				{:else if variant === 'kakuro'}
					Preparando kakuros…
				{:else if puzzleTotal > 1}
					Con {plural(puzzleTotal, puzzleNoun(variant), puzzleNounPlural(variant))} necesitas al
					menos {puzzleTotal} palabras. Añade más o reduce la cantidad.
				{:else}
					Añade al menos una palabra para generar {variant === 'crucigrama'
						? 'el crucigrama'
						: 'la sopa'}.
				{/if}
			</p>
		{/if}
	</div>
</section>

<style>
	.preview-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 16px;
	}
	.preview-head h2 {
		margin: 0 0 2px;
	}
	.meta {
		margin: 0;
		font-size: 13px;
		color: var(--ink-56);
		font-variant-numeric: tabular-nums;
	}
	.preview {
		padding: 32px;
		background: var(--wash);
		border-radius: 12px;
	}
	.sheets {
		display: grid;
		justify-items: center;
		gap: 24px;
	}
	.sheet-page {
		display: flex;
		width: min(100%, var(--sheet-width, 520px));
		margin-inline: auto;
		aspect-ratio: var(--paper-ratio, 210 / 297);
		padding: 4.5%;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.page-grid {
		display: grid;
		grid-template-columns: repeat(var(--cols, 1), minmax(0, 1fr));
		grid-template-rows: repeat(var(--rows, 1), minmax(0, 1fr));
		gap: 3%;
		width: 100%;
		height: 100%;
	}
	.sheet-cell {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		min-height: 0;
	}
	.empty {
		margin: 0;
		padding: 56px 24px;
		text-align: center;
		font-size: 14px;
		color: var(--ink-56);
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	@media (max-width: 980px) {
		.preview {
			padding: 16px;
		}
	}
	@media (max-width: 520px) {
		.preview-head {
			align-items: center;
			flex-wrap: wrap;
		}
	}
	@media print {
		.preview-head {
			display: none;
		}
		.preview {
			padding: 0;
			background: none;
			border-radius: 0;
		}
		.sheets {
			gap: 0;
		}
		.sheet-page {
			display: block;
			width: 100%;
			aspect-ratio: auto;
			padding: 0;
			background: none;
			border: 0;
			border-radius: 0;
		}
		.page-grid {
			height: auto;
			min-height: calc(var(--page-h, 297mm) - 2 * var(--page-margin, 10mm));
			gap: 3mm;
			align-content: center;
		}
		.sheet-cell {
			align-items: center;
		}
		.sheet-page + .sheet-page {
			break-before: page;
		}
		.empty {
			display: none;
		}
	}
</style>
