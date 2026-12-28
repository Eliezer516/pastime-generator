<script>
	import { tick } from 'svelte';
	import Sheet from './Sheet.svelte';
	import { mm, plural, puzzleNoun, puzzleNounPlural, sheetName } from '#lib/format.js';
	import { pageLayout } from '#lib/layout.js';
	import { puzzleMarginFor } from '#lib/sizing.js';

	let {
		paper,
		pages,
		title,
		compact,
		variant,
		withAnswers,
		puzzleTotal,
		sheetWidth,
		puzzleMargin = null,
		printable,
		booklet = false,
		guideHorizontal = false,
		guideVertical = false,
		wordPuzzleCount = 0,
		sudokuLevelLabel,
		killerLevelLabel,
		kakuroSize,
		calcudokuSize,
		calcudokuLevelLabel,
		shikakuSize,
		mazeSize,
		mazeLevelLabel,
		mathLevelLabel,
		onShuffle
	} = $props();

	const perSheet = $derived(pages.length ? pages[0].length : 1);
	const marginMm = $derived(puzzleMarginFor(paper, puzzleMargin, perSheet));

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

	const slides = $derived.by(() => {
		const out = pages.map((page) => ({ page, solutions: false }));
		if (withAnswers) {
			pages.forEach((page) => out.push({ page, solutions: true }));
		}
		return out;
	});

	const thumbWidth = 60;

	let index = $state(0);
	let dialogEl = $state(null);
	let dialogOpen = $state(false);
	let sliderEl = $state(null);
	let drag = null;
	let lastSwipe = 0;

	// Mantiene el índice dentro del número real de páginas al cambiar de opciones.
	$effect(() => {
		if (index > slides.length - 1) index = Math.max(0, slides.length - 1);
	});

	$effect(() => {
		index;
		slides.length;
		const root = dialogOpen ? dialogEl : sliderEl;
		const el = root?.querySelector(`.thumb[data-index="${index}"]`);
		el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});

	function solutionsGridMax(gridMax) {
		// «Soluciones» añade una línea a la cabecera; se reduce un poco la
		// cuadrícula para que cada hoja de soluciones siga cabiendo en una página.
		return Math.max(12, gridMax - 4);
	}

	// La vista previa dibuja la hoja a una escala distinta de la de impresión:
	// los milímetros CSS son más grandes que los del papel reducido. Este
	// factor ajusta las cuadrículas para que guarden la misma proporción que al
	// imprimir y no se salgan de su celda en las hojas con dos o cuatro puzles.
	function previewScale(node, paperWidth) {
		const cssPxPerMm = 96 / 25.4;
		const apply = () => {
			if (!node.clientWidth) return;
			node.style.setProperty(
				'--grid-scale',
				String(node.clientWidth / ((paperWidth || 210) * cssPxPerMm))
			);
		};
		const observer = new ResizeObserver(apply);
		observer.observe(node);
		apply();
		return {
			update(nextWidth) {
				paperWidth = nextWidth;
				apply();
			},
			destroy() {
				observer.disconnect();
			}
		};
	}

	function slideLabel(slide) {
		if (!slide) return '';
		if (slide.solutions) return 'Soluciones';
		return [...new Set(slide.page.map((item) => sheetName(item.variant)))].join(' y ');
	}

	function go(delta) {
		if (!slides.length) return;
		index = Math.min(slides.length - 1, Math.max(0, index + delta));
	}

	function onKey(event) {
		if (event.key === 'ArrowRight') {
			event.preventDefault();
			go(1);
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault();
			go(-1);
		} else if (event.key === 'Home') {
			event.preventDefault();
			index = 0;
		} else if (event.key === 'End') {
			event.preventDefault();
			index = Math.max(0, slides.length - 1);
		}
	}

	function onPointerDown(event) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		drag = { x: event.clientX, y: event.clientY };
	}

	function onPointerUp(event) {
		if (!drag) return;
		const dx = event.clientX - drag.x;
		const dy = event.clientY - drag.y;
		drag = null;
		if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
			lastSwipe = performance.now();
			go(dx < 0 ? 1 : -1);
		}
	}

	function onPointerCancel() {
		drag = null;
	}

	function openFull(event, target) {
		if (performance.now() - lastSwipe < 350) {
			event?.preventDefault();
			return;
		}
		index = target;
		dialogOpen = true;
		tick().then(() => dialogEl?.showModal());
	}

	function closeFull() {
		dialogEl?.close();
	}
</script>

{#snippet pageView(page, solutions)}
	{@const layout = pageLayout(page.length)}
	<div class="sheet-page" use:previewScale={paper.w}>
		<div
			class="page-grid"
			style="--cols: {layout.cols}; --rows: {layout.rows}; --cell-pad: {(marginMm * layout.cols * 100) / paper.w}%"
		>
			{#each page as item, itemIndex (itemIndex)}
				<div class="sheet-cell">
					<Sheet
						{title}
						puzzle={item.puzzle}
						gridMax={solutions ? solutionsGridMax(item.gridMax) : item.gridMax}
						{compact}
						variant={item.variant}
						hint={solutions ? null : item.hint}
						{solutions}
						label={solutions ? 'Soluciones' : ''}
					/>
				</div>
			{/each}
			{#if guideHorizontal}
				<span class="guide horizontal" aria-hidden="true"></span>
			{/if}
			{#if guideVertical}
				<span class="guide vertical" aria-hidden="true"></span>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet thumbView(slide, i)}
	<span class="thumb-frame" aria-hidden="true">
		<span
			class="thumb-inner"
			style="--sheet-width: {sheetWidth}px; width: {sheetWidth}px; height: {Math.round(
				(sheetWidth * paper.h) / paper.w
			)}px; transform: scale({thumbWidth / sheetWidth})"
		>
			{@render pageView(slide.page, slide.solutions)}
		</span>
	</span>
	<span class="thumb-num" aria-hidden="true">{i + 1}</span>
{/snippet}

<section class="preview-wrap" aria-label="Vista previa">
	<div class="preview-head">
		<div>
			<h2>Vista previa</h2>
			<p class="meta">
				{paper.label} · {mm(paper.w)} × {mm(paper.h)} mm
				{#if pages.length}
					{#if booklet}
						· {plural(pages.length, 'hoja', 'hojas')} · {plural(puzzleTotal, 'puzle', 'puzles')}
						{#if perSheet > 1}· {perSheet} por hoja{/if}
					{:else}
						· {plural(puzzleTotal, puzzleNoun(variant), puzzleNounPlural(variant))}
						{#if perSheet > 1}· {perSheet} por hoja{/if}
						{#if variant === 'sudoku'}
							· {sudokuLevelLabel}
						{:else if variant === 'killer'}
							· {killerLevelLabel}
						{:else if variant === 'kakuro'}
							· {kakuroSize} × {kakuroSize}
						{:else if variant === 'calcudoku'}
							· {calcudokuSize} × {calcudokuSize} · {calcudokuLevelLabel}
						{:else if variant === 'shikaku'}
							· {shikakuSize} × {shikakuSize}
						{:else if variant === 'laberinto'}
							· {mazeSize} × {mazeSize} · {mazeLevelLabel}
						{:else if variant === 'mathcross'}
							· {mathLevelLabel}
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
		{#if slides.length}
			<div
				class="slider"
				bind:this={sliderEl}
				role="group"
				aria-roledescription="carrusel"
				aria-label="Páginas de la vista previa"
				style="--paper-ratio: {paper.w} / {paper.h}; --sheet-width: {sheetWidth}px"
			>
				<div
					class="stage"
					role="group"
					aria-label="Desliza para cambiar de página"
					onpointerdown={onPointerDown}
					onpointerup={onPointerUp}
					onpointercancel={onPointerCancel}
				>
					<div class="track" style="transform: translateX(-{index * 100}%)">
						{#each slides as slide, i (i)}
							<div
								class="slide"
								aria-hidden={i !== index}
								aria-label="Página {i + 1} de {slides.length}: {slideLabel(slide)}"
							>
								{@render pageView(slide.page, slide.solutions)}
								<button
									class="open"
									type="button"
									tabindex={i === index ? 0 : -1}
									aria-label="Ampliar la página {i + 1} a pantalla completa"
									onkeydown={onKey}
									onclick={(event) => openFull(event, i)}
								></button>
							</div>
						{/each}
					</div>
					{#if slides.length > 1}
						<button
							class="nav prev"
							type="button"
							aria-label="Página anterior"
							disabled={index === 0}
							onkeydown={onKey}
							onclick={() => go(-1)}>←</button
						>
						<button
							class="nav next"
							type="button"
							aria-label="Página siguiente"
							disabled={index === slides.length - 1}
							onkeydown={onKey}
							onclick={() => go(1)}>→</button
						>
					{/if}
				</div>

				<div class="bar">
					<span class="count" aria-live="polite">{index + 1} de {slides.length}</span>
					<span class="kind">{slideLabel(slides[index])}</span>
				</div>

				{#if slides.length > 1}
					<div class="thumbs" aria-label="Miniaturas de las páginas">
						{#each slides as slide, i (i)}
							<button
								class="thumb"
								type="button"
								data-index={i}
								aria-current={i === index}
								aria-label="Ir a la página {i + 1}: {slideLabel(slide)}"
								onkeydown={onKey}
								onclick={() => (index = i)}
							>
								{@render thumbView(slide, i)}
							</button>
						{/each}
					</div>
				{/if}
			</div>
		{:else}
			<p class="empty">
				{#if booklet}
					{#if wordPuzzleCount > 0}
						Este modo necesita al menos
						{plural(wordPuzzleCount, 'palabra', 'palabras')} para los puzles de sopas y
						crucigramas. Añade más, reduce las hojas o baja los puzles por hoja.
					{:else}
						Preparando los puzles variados…
					{/if}
				{:else if variant === 'sudoku'}
					Preparando sudokus…
				{:else if variant === 'killer'}
					Preparando killer sudokus…
				{:else if variant === 'kakuro'}
					Preparando kakuros…
				{:else if variant === 'calcudoku'}
					Preparando calcudokus…
				{:else if variant === 'shikaku'}
					Preparando shikakus…
				{:else if variant === 'laberinto'}
					Preparando laberintos…
				{:else if variant === 'mathcross'}
					Preparando crucigramas matemáticos…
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

<dialog
	class="full"
	bind:this={dialogEl}
	aria-label="Vista previa a pantalla completa"
	style="--paper-ratio: {paper.w} / {paper.h}; --ratio: {paper.w / paper.h}"
	onkeydown={onKey}
	onclose={() => (dialogOpen = false)}
>
	{#if dialogOpen && slides.length}
		<div class="full-head">
			<p class="full-meta">
				<span class="count">{index + 1} de {slides.length}</span>
				<span class="kind">{slideLabel(slides[index])}</span>
			</p>
			<button class="btn outline" type="button" onclick={closeFull}>Cerrar</button>
		</div>

		<div
			class="full-stage"
			role="group"
			aria-label="Desliza para cambiar de página"
			onpointerdown={onPointerDown}
			onpointerup={onPointerUp}
			onpointercancel={onPointerCancel}
		>
			{@render pageView(slides[index].page, slides[index].solutions)}
			{#if slides.length > 1}
				<button
					class="nav prev"
					type="button"
					aria-label="Página anterior"
					disabled={index === 0}
					onclick={() => go(-1)}>←</button
				>
				<button
					class="nav next"
					type="button"
					aria-label="Página siguiente"
					disabled={index === slides.length - 1}
					onclick={() => go(1)}>→</button
				>
			{/if}
		</div>

		<div class="thumbs full-thumbs" aria-label="Miniaturas de las páginas">
			{#each slides as slide, i (i)}
				<button
					class="thumb"
					type="button"
					data-index={i}
					aria-current={i === index}
					aria-label="Ir a la página {i + 1}: {slideLabel(slide)}"
					onclick={() => (index = i)}
				>
					{@render thumbView(slide, i)}
				</button>
			{/each}
		</div>
	{/if}
</dialog>

<style>
	.preview-wrap {
		position: sticky;
		top: 20px;
	}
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
	.slider {
		outline-offset: 4px;
	}
	.stage {
		position: relative;
		overflow: hidden;
		touch-action: pan-y;
	}
	.track {
		display: flex;
		transition: transform 0.3s ease;
	}
	.slide {
		position: relative;
		flex: 0 0 100%;
		display: flex;
		justify-content: center;
		align-items: flex-start;
		padding: 0 44px;
		min-width: 0;
	}
	.sheet-page {
		display: flex;
		width: min(100%, var(--sheet-width, 520px));
		aspect-ratio: var(--paper-ratio, 210 / 297);
		padding: 0;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 2px;
		box-shadow: 0 1px 3px rgb(0 0 0 / 6%);
	}
	.page-grid {
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--cols, 1), minmax(0, 1fr));
		grid-template-rows: repeat(var(--rows, 1), minmax(0, 1fr));
		gap: 0;
		width: 100%;
		height: 100%;
	}
	.guide {
		position: absolute;
		display: block;
		pointer-events: none;
	}
	.guide.horizontal {
		top: 50%;
		right: 0;
		left: 0;
		border-top: 1px dashed rgb(0 0 0 / 45%);
	}
	.guide.vertical {
		top: 0;
		bottom: 0;
		left: 50%;
		border-left: 1px dashed rgb(0 0 0 / 45%);
	}
	.sheet-cell {
		container-type: inline-size;
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		min-height: 0;
		padding: var(--cell-pad, 0);
	}
	.open {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		background: transparent;
		border: 0;
		border-radius: 2px;
		cursor: zoom-in;
	}
	.nav {
		position: absolute;
		top: 50%;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		margin-top: -17px;
		padding: 0;
		font-size: 18px;
		line-height: 1;
		color: var(--ink);
		background: #fff;
		border: 1px solid var(--line-strong);
		border-radius: 50%;
	}
	.nav:disabled {
		opacity: 0.3;
		cursor: default;
	}
	.nav.prev {
		left: 4px;
	}
	.nav.next {
		right: 4px;
	}
	.bar {
		display: flex;
		align-items: baseline;
		justify-content: center;
		gap: 10px;
		margin-top: 12px;
		font-size: 13px;
		color: var(--ink-56);
		font-variant-numeric: tabular-nums;
	}
	.count {
		font-weight: 600;
		color: var(--ink);
	}
	.kind {
		text-transform: lowercase;
	}
	.thumbs {
		display: flex;
		justify-content: safe center;
		gap: 8px;
		margin-top: 10px;
		padding: 4px 2px 8px;
		overflow-x: auto;
		scrollbar-width: thin;
	}
	.thumb {
		flex: 0 0 auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 4px;
		background: none;
		border: 1px solid transparent;
		border-radius: 6px;
	}
	.thumb:hover {
		background: var(--hover);
	}
	.thumb[aria-current='true'] {
		border-color: var(--ink);
		background: #fff;
	}
	.thumb-frame {
		position: relative;
		display: block;
		width: 60px;
		aspect-ratio: var(--paper-ratio, 210 / 297);
		background: #fff;
		border: 1px solid var(--line);
		overflow: hidden;
		pointer-events: none;
	}
	.thumb-inner {
		position: absolute;
		top: 0;
		left: 0;
		display: block;
		transform-origin: top left;
		pointer-events: none;
	}
	.thumb-num {
		font-size: 11px;
		color: var(--ink-56);
		font-variant-numeric: tabular-nums;
	}
	.thumb[aria-current='true'] .thumb-num {
		color: var(--ink);
		font-weight: 600;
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

	.full {
		width: 100vw;
		height: 100dvh;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		color: var(--ink);
		background: #fff;
		border: 0;
	}
	.full[open] {
		display: flex;
		flex-direction: column;
	}
	.full::backdrop {
		background: rgb(255 255 255 / 96%);
	}
	.full-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 12px 20px;
		border-bottom: 1px solid var(--line);
	}
	.full-meta {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		font-size: 14px;
		color: var(--ink-56);
	}
	.full-stage {
		position: relative;
		flex: 1;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 12px 52px;
		overflow: hidden;
		container-type: size;
		touch-action: pan-y;
	}
	.full-stage .sheet-page {
		width: min(100cqw, calc(100cqh * var(--ratio, 0.707)));
	}
	.full-stage .nav.prev {
		left: 10px;
	}
	.full-stage .nav.next {
		right: 10px;
	}
	.full-thumbs {
		flex: 0 0 auto;
		margin-top: 0;
		padding: 10px 20px 14px;
		border-top: 1px solid var(--line);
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
		.slide {
			padding: 0 38px;
		}
		.nav {
			width: 28px;
			height: 28px;
			margin-top: -14px;
		}
		.full-head {
			padding: 10px 12px;
		}
		.full-stage {
			padding: 8px 44px;
		}
		.full-thumbs {
			padding: 8px 12px 10px;
		}
	}

	@media print {
		.preview-head,
		.bar,
		.thumbs,
		.nav,
		.open,
		.full {
			display: none !important;
		}
		.preview {
			padding: 0;
			background: none;
			border-radius: 0;
		}
		.stage {
			overflow: visible;
			touch-action: auto;
		}
		.track {
			display: block;
			transform: none !important;
			transition: none;
		}
		.slide {
			display: block;
			width: 100%;
			padding: 0;
		}
		.slide + .slide {
			break-before: page;
		}
		.sheet-page {
			display: block;
			width: 100%;
			aspect-ratio: auto;
			padding: 0;
			background: none;
			border: 0;
			border-radius: 0;
			box-shadow: none;
			/* Al imprimir, las medidas en milímetros ya son las reales. */
			--grid-scale: 1 !important;
		}
		.page-grid {
			height: auto;
			min-height: var(--page-h, 297mm);
			gap: 0;
			align-content: center;
		}
		.sheet-cell {
			align-items: center;
		}
		.guide.horizontal {
			border-top: 0.6pt dashed #555;
		}
		.guide.vertical {
			border-left: 0.6pt dashed #555;
		}
	}
</style>
