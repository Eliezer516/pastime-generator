<script>
	import { onMount } from 'svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import { PAPERS } from '#lib/paper.js';
	import { PRESETS, generateWords } from '#lib/ai.js';
	import { makeCrossword } from '#lib/crossword.js';
	import { makeSudoku, SUDOKU_LEVELS } from '#lib/sudoku.js';
	import { makeKakuro, KAKURO_SIZES } from '#lib/kakuro.js';
	import { autoSize, cleanWords, makePuzzle, splitWords, MAX_WORDS, WORDS_PER_SHEET } from '#lib/wordsearch.js';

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
	const GRID_PRESETS = [8, 10, 12, 15, 18, 20, 24];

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
	let withAnswers = $state(false);
	let withHint = $state(false);
	let seed = $state(1);

	let provider = $state('openai');
	let baseUrl = $state(PRESETS[0].url);
	let model = $state(PRESETS[0].model);
	let apiKey = $state('');
	let theme = $state('');
	let count = $state(12);
	let aiBusy = $state(false);
	let aiError = $state('');
	let aiStatus = $state('');

	let ready = $state(false);

	const words = $derived(cleanWords(wordsText));
	const paper = $derived(Object.hasOwn(PAPERS, paperId) ? PAPERS[paperId] : PAPERS.a4);
	const puzzleNoun = $derived(
		mode === 'sudoku'
			? 'sudoku'
			: mode === 'kakuro'
				? 'kakuro'
				: mode === 'crucigrama'
					? 'crucigrama'
					: 'sopa'
	);
	const puzzleNounPlural = $derived(
		mode === 'sudoku'
			? 'sudokus'
			: mode === 'kakuro'
				? 'kakuros'
				: mode === 'crucigrama'
					? 'crucigramas'
					: 'sopas'
	);
	const sheetName = $derived(
		mode === 'sudoku'
			? 'Sudoku'
			: mode === 'kakuro'
				? 'Kakuro'
				: mode === 'crucigrama'
					? 'Crucigrama'
					: 'Sopa'
	);
	const puzzleTotal = $derived(Math.min(12, Math.max(1, Math.round(Number(puzzleCount) || 1))));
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
	const skippedWords = $derived(words.slice(puzzleTotal * WORDS_PER_SHEET));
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
	const perSheetWords = $derived.by(() => {
		if (!puzzles) return '';
		const counts = puzzles.map((puzzle) => puzzle.placed.length);
		const min = Math.min(...counts);
		const max = Math.max(...counts);
		if (puzzles.length === 1) return plural(counts[0], 'palabra', 'palabras');
		return min === max
			? `${plural(min, 'palabra', 'palabras')} por ${puzzleNoun}`
			: `${min}–${max} palabras por ${puzzleNoun}`;
	});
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
	function wordReserve(count) {
		const rows = Math.ceil(count / 3);
		return rows * (compactPaper ? 5.2 : 6.4) + (compactPaper ? 20 : 26) + 6;
	}
	const gridMax = $derived.by(() => {
		if (mode === 'sudoku' || mode === 'kakuro') {
			return Math.round(Math.min(innerWidth, innerHeight - (compactPaper ? 16 : 22)) * 10) / 10;
		}
		if (!puzzles?.length) {
			return Math.round(Math.min(innerWidth, innerHeight - wordReserve(0)) * 10) / 10;
		}
		const limit = Math.min(
			...puzzles.map((puzzle) => {
				const available = innerHeight - wordReserve(puzzle.placed.length);
				const aspect = mode === 'crucigrama' ? puzzle.width / puzzle.height : 1;
				return Math.min(innerWidth, available * aspect);
			})
		);
		return Math.round(Math.max(40, limit) * 10) / 10;
	});
	const crowdedPaper = $derived(
		compactPaper && puzzles ? puzzles.some((puzzle) => puzzle.placed.length > 24) : false
	);
	const aiTotal = $derived(
		Math.min(MAX_WORDS, Math.max(4, Number(count) || 12) * puzzleTotal)
	);

	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem('sopa') ?? 'null');
			if (saved && typeof saved === 'object') {
				if (typeof saved.title === 'string') title = saved.title;
				if (typeof saved.wordsText === 'string') wordsText = saved.wordsText;
				if (['sopa', 'crucigrama', 'sudoku', 'kakuro'].includes(saved.mode)) mode = saved.mode;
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

	function mm(value) {
		return Number.isInteger(value) ? value : Number(value.toFixed(1));
	}

	function plural(count, singular, plural) {
		return `${count} ${count === 1 ? singular : plural}`;
	}

	function generateSudokus(total, level, _seed) {
		// Leer la semilla aquí hace que «Otra combinación» genere sudokus nuevos.
		return Array.from({ length: total }, () => makeSudoku(level));
	}

	function defaultTitle(value) {
		return value === 'sudoku'
			? 'Sudoku'
			: value === 'kakuro'
				? 'Kakuro'
				: value === 'crucigrama'
					? 'Crucigrama'
					: 'Sopa de letras';
	}

	function changeMode(next) {
		if (next === mode) return;
		const previousDefault = defaultTitle(mode);
		mode = next;
		if (title === previousDefault) title = defaultTitle(next);
	}

	function toggleAuto(event) {
		autoGrid = event.currentTarget.checked;
		if (!autoGrid) manualSize = effectiveSize;
	}

	function applySize(value) {
		manualSize = Math.min(24, Math.max(8, Math.round(Number(value) || effectiveSize)));
		autoGrid = false;
	}

	function shuffle() {
		seed = Math.floor(Math.random() * 1e9);
	}

	function chooseProvider(id) {
		provider = id;
		const preset = PRESETS.find((item) => item.id === id);
		if (preset && id !== 'custom') {
			baseUrl = preset.url;
			model = preset.model;
		}
	}

	async function createWithAI(event) {
		event.preventDefault();
		aiBusy = true;
		aiError = '';
		aiStatus = '';
		try {
			const list = await generateWords({ baseUrl, model, apiKey, theme, count: aiTotal });
			wordsText = list.join('\n');
			if (list.length < puzzleTotal) {
				aiStatus = `${plural(list.length, 'palabra añadida', 'palabras añadidas')}. La IA no dio palabras suficientes para ${plural(puzzleTotal, puzzleNoun, puzzleNounPlural)}; añade más o reduce la cantidad.`;
			} else {
				aiStatus = `${plural(list.length, 'palabra añadida', 'palabras añadidas')}${puzzleTotal > 1 ? ` para ${plural(puzzleTotal, puzzleNoun, puzzleNounPlural)}` : ''}.`;
			}
		} catch (error) {
			aiError = error instanceof Error ? error.message : 'No se pudieron generar las palabras.';
		} finally {
			aiBusy = false;
		}
	}

	function printPuzzle() {
		if (printable) window.print();
	}
</script>

<svelte:head>
	<title>Sopas de letras, crucigramas, sudokus y kakuros — generador para imprimir</title>
	<meta
		name="description"
		content="Genera sopas de letras, crucigramas, sudokus y kakuros con tus propias palabras o con IA. Elige A3, A4, A5, A6, Carta, Media carta, 1/4 de carta o Legal e imprime con o sin soluciones."
	/>
</svelte:head>

<div class="app">
	<header class="app-header">
		<div>
			<h1>Sopas de letras, crucigramas, sudokus y kakuros</h1>
			<p class="tagline">Puzles listos para imprimir</p>
		</div>
		<button class="btn primary" onclick={printPuzzle} disabled={!printable}>Imprimir</button>
	</header>

	<main class="app-body">
		<aside class="panel" aria-label="Ajustes">
			<section class="group">
				<h2>Hoja</h2>

				<div class="field">
					<label for="mode">Tipo de puzle</label>
					<select id="mode" value={mode} onchange={(event) => changeMode(event.currentTarget.value)}>
						<option value="sopa">Sopa de letras</option>
						<option value="crucigrama">Crucigrama</option>
						<option value="sudoku">Sudoku</option>
						<option value="kakuro">Kakuro</option>
					</select>
					{#if mode === 'crucigrama'}
						<p class="hint">Solo palabras cruzadas, sin preguntas.</p>
					{:else if mode === 'sudoku'}
						<p class="hint">Cuadrícula de 9 × 9 con solución.</p>
					{:else if mode === 'kakuro'}
						<p class="hint">Sumas en filas y columnas sin repetir del 1 al 9.</p>
					{/if}
				</div>

				<div class="field">
					<label for="title">Título</label>
					<input id="title" bind:value={title} maxlength="60" />
				</div>

				<div class="row" class:single={mode === 'crucigrama'}>
					<div class="field">
						<label for="paper">Tamaño</label>
						<select id="paper" bind:value={paperId}>
							{#each Object.entries(PAPERS) as [id, size]}
								<option value={id}>{size.label} · {mm(size.w)} × {mm(size.h)} mm</option>
							{/each}
						</select>
					</div>
					{#if mode === 'sopa'}
						<div class="field">
							<label for="difficulty">Dificultad</label>
							<select id="difficulty" bind:value={difficulty}>
								<option value="facil">Fácil</option>
								<option value="normal">Normal</option>
								<option value="dificil">Difícil</option>
							</select>
						</div>
					{:else if mode === 'sudoku'}
						<div class="field">
							<label for="sudoku-level">Dificultad</label>
							<select id="sudoku-level" bind:value={sudokuLevel}>
								{#each SUDOKU_LEVELS as level}
									<option value={level.id}>{level.label}</option>
								{/each}
							</select>
						</div>
					{:else if mode === 'kakuro'}
						<div class="field">
							<label for="kakuro-size">Cuadrícula</label>
							<select id="kakuro-size" bind:value={kakuroSize}>
								{#each KAKURO_SIZES as size}
									<option value={size.id}>{size.label}</option>
								{/each}
							</select>
						</div>
					{/if}
				</div>

				{#if mode === 'sopa'}
					<div class="field">
						<div class="field-head">
							<label for="grid">Cuadrícula</label>
							<output for="grid">{effectiveSize} × {effectiveSize}</output>
						</div>
						<div class="sizes">
							<div class="presets" role="group" aria-label="Tamaños predeterminados">
								{#each GRID_PRESETS as preset}
									<button
										type="button"
										class="chip"
										class:active={!autoGrid && manualSize === preset}
										aria-pressed={!autoGrid && manualSize === preset}
										onclick={() => applySize(preset)}
									>
										{preset}
									</button>
								{/each}
							</div>
							<input
								id="grid"
								type="number"
								min="8"
								max="24"
								value={autoGrid ? effectiveSize : manualSize}
								onchange={(event) => applySize(event.currentTarget.value)}
							/>
						</div>
						<p class="hint">Tamaños rápidos o uno propio de 8 a 24.</p>
						<label class="check">
							<input type="checkbox" checked={autoGrid} onchange={toggleAuto} />
							Ajustar automáticamente
						</label>
					</div>
				{:else if mode === 'crucigrama'}
					<p class="hint">La cuadrícula se ajusta sola a las palabras de cada crucigrama.</p>
				{/if}

				<div class="field">
					<label for="sheets">Cantidad de {puzzleNounPlural}</label>
					<input
						id="sheets"
						type="number"
						min="1"
						max="12"
						bind:value={puzzleCount}
						onchange={() => (puzzleCount = puzzleTotal)}
					/>
					<p class="hint">
						{#if mode === 'sudoku' || mode === 'kakuro'}
							Cada {puzzleNoun} se genera al momento y es distinto.
						{:else}
							Las palabras se reparten entre {mode === 'crucigrama' ? 'los crucigramas' : 'las sopas'},
							sin repetir.
						{/if}
					</p>
				</div>

				{#if mode === 'crucigrama'}
					<label class="check">
						<input type="checkbox" bind:checked={withHint} />
						Añadir una palabra como pista inicial
					</label>
				{/if}

				<label class="check">
					<input type="checkbox" bind:checked={withAnswers} />
					Incluir hoja de soluciones
				</label>
			</section>

			{#if mode !== 'sudoku' && mode !== 'kakuro'}
				<section class="group">
					<div class="group-head">
						<h2 id="words-title">Palabras</h2>
						<span class="meta">{plural(words.length, 'palabra', 'palabras')}</span>
					</div>
					<textarea
						id="words"
						bind:value={wordsText}
						rows="12"
						aria-labelledby="words-title"
						aria-describedby="words-hint"
						spellcheck="false"
					></textarea>
					<p class="hint" id="words-hint">
						Una por línea o separadas por comas. De 2 a 20 letras; sin tildes ni espacios.
						Se reparten entre {mode === 'crucigrama' ? 'los crucigramas' : 'las sopas'}.
					</p>
					{#if words.length && words.length < puzzleTotal}
						<p class="notice" role="status">
							Con {plural(puzzleTotal, puzzleNoun, puzzleNounPlural)} necesitas al menos {puzzleTotal}
							palabras. Añade más o reduce la cantidad.
						</p>
					{/if}
					{#if skippedWords.length}
						<p class="notice" role="status">
							Cada {puzzleNoun} admite {WORDS_PER_SHEET} palabras. Se usarán {usableWords.length} de {words.length}.
						</p>
					{/if}
					{#if unplacedWords.length}
						<p class="notice" role="status">
							No se pudieron cruzar: {unplacedWords.join(', ')}.
							{mode === 'sopa' ? 'Aumenta la cuadrícula o acorta las palabras.' : 'Acorta las palabras o reduce la cantidad.'}
						</p>
					{/if}
					{#if crowdedPaper}
						<p class="notice" role="status">
							En {paper.label} caben unas 24 palabras. Para una lista más larga, elige un papel mayor.
						</p>
					{/if}
				</section>

				<section class="group">
					<details>
						<summary>Crear palabras con IA</summary>
						<form class="fields" onsubmit={createWithAI} aria-busy={aiBusy}>
							<div class="field">
								<label for="provider">Proveedor</label>
								<select id="provider" value={provider} onchange={(event) => chooseProvider(event.currentTarget.value)}>
									{#each PRESETS as preset}
										<option value={preset.id}>{preset.label}</option>
									{/each}
								</select>
							</div>

							<div class="field">
								<label for="base-url">URL de la API</label>
								<input id="base-url" bind:value={baseUrl} placeholder="https://api.openai.com/v1" />
							</div>

							<div class="field">
								<label for="model">Modelo</label>
								<input id="model" bind:value={model} placeholder="gpt-4o-mini" />
							</div>

							<div class="field">
								<label for="api-key">API key</label>
								<input
									id="api-key"
									type="password"
									bind:value={apiKey}
									autocomplete="off"
									placeholder="Clave del proveedor"
								/>
								<p class="hint">
									Se envía solo a tu proveedor y se guarda en esta pestaña. Si usas Ollama local, deja
									la clave vacía y permite el origen del sitio.
								</p>
							</div>

							<div class="row">
								<div class="field">
									<label for="theme">Tema</label>
									<input id="theme" bind:value={theme} placeholder="animales del mar" />
								</div>
								<div class="field">
									<label for="count">Palabras por {puzzleNoun}</label>
									<input
										id="count"
										type="number"
										min="4"
										max={WORDS_PER_SHEET}
										bind:value={count}
										onchange={() =>
											(count = Math.min(
												WORDS_PER_SHEET,
												Math.max(4, Math.round(Number(count) || 12))
											))}
									/>
								</div>
							</div>

							<p class="hint">
								Se pedirán {aiTotal} palabras en total para
								{plural(puzzleTotal, puzzleNoun, puzzleNounPlural)}.
							</p>

							<button class="btn outline block" type="submit" disabled={aiBusy}>
								{aiBusy ? 'Creando…' : 'Crear palabras'}
							</button>

							{#if aiError}<p class="error" role="alert">{aiError}</p>{/if}
							{#if aiStatus}<p class="hint" role="status">{aiStatus}</p>{/if}
						</form>
					</details>
				</section>
			{/if}
		</aside>

		<section class="preview-wrap" aria-label="Vista previa">
			<div class="preview-head">
				<div>
					<h2>Vista previa</h2>
					<p class="meta">
						{paper.label} · {mm(paper.w)} × {mm(paper.h)} mm
						{#if sheetPuzzles?.length}
							· {plural(puzzleTotal, puzzleNoun, puzzleNounPlural)}
							{#if mode === 'sudoku'}
								· {sudokuLevelLabel}
							{:else if mode === 'kakuro'}
								· {kakuroSize} × {kakuroSize}
							{:else}
								· {perSheetWords}
							{/if}
						{/if}
					</p>
				</div>
				<button class="btn outline" onclick={shuffle} disabled={!printable}>Otra combinación</button>
			</div>

			<div class="preview">
				{#if sheetPuzzles?.length}
					<div class="sheets" style="--sheet-width: {sheetWidth}px">
						{#each sheetPuzzles as puzzle, index (index)}
							<div class="sheet-page">
								<Sheet
									{title}
									{puzzle}
									{gridMax}
									compact={compactPaper}
									variant={mode}
									hint={mode === 'crucigrama' && withHint ? (puzzle.placed[0] ?? null) : null}
									label={puzzleTotal > 1
										? `${sheetName} ${index + 1} de ${puzzleTotal}`
										: ''}
								/>
							</div>
						{/each}
						{#if withAnswers}
							{#each sheetPuzzles as puzzle, index (index)}
								<div class="sheet-page">
									<Sheet
										{title}
										{puzzle}
										{gridMax}
										compact={compactPaper}
										variant={mode}
										solutions
										label={`Soluciones${puzzleTotal > 1 ? ` · ${sheetName} ${index + 1} de ${puzzleTotal}` : ''}`}
									/>
								</div>
							{/each}
						{/if}
					</div>
				{:else}
					<p class="empty">
						{#if mode === 'sudoku'}
							Preparando sudokus…
						{:else if mode === 'kakuro'}
							Preparando kakuros…
						{:else if puzzleTotal > 1}
							Con {plural(puzzleTotal, puzzleNoun, puzzleNounPlural)} necesitas al menos {puzzleTotal} palabras. Añade más o reduce la cantidad.
						{:else}
							Añade al menos una palabra para generar {mode === 'crucigrama' ? 'el crucigrama' : 'la sopa'}.
						{/if}
					</p>
				{/if}
			</div>
		</section>
	</main>
</div>

<style>
	.app {
		min-height: 100vh;
	}
	.app-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		max-width: 1240px;
		margin: 0 auto;
		padding: 20px 40px;
		border-bottom: 1px solid var(--line);
	}
	h1 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.tagline {
		margin: 2px 0 0;
		font-size: 13px;
		color: var(--ink-56);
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
	.group + .group {
		margin-top: 24px;
		padding-top: 24px;
		border-top: 1px solid var(--line);
	}
	h2 {
		margin: 0 0 14px;
		font-size: 15px;
		font-weight: 600;
		letter-spacing: -0.005em;
	}
	.group-head,
	.field-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}
	.group-head h2 {
		margin: 0 0 14px;
	}
	.meta {
		font-size: 13px;
		color: var(--ink-56);
		font-variant-numeric: tabular-nums;
	}
	.field {
		display: grid;
		gap: 6px;
		margin-bottom: 14px;
	}
	label {
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-64);
	}
	output {
		font-size: 13px;
		color: var(--ink-56);
		font-variant-numeric: tabular-nums;
	}
	input:not([type='checkbox']):not([type='range']),
	select,
	textarea {
		width: 100%;
		min-height: 40px;
		padding: 8px 12px;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius);
		background: #fff;
		font-size: 14px;
	}
	textarea {
		min-height: 168px;
		resize: vertical;
		line-height: 1.6;
	}
	.sizes {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px;
		margin: 6px 0 10px;
	}
	.presets {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		gap: 4px;
	}
	.chip {
		height: 32px;
		min-width: 34px;
		padding: 0 6px;
		border: 1px solid var(--line-strong);
		border-radius: 6px;
		background: #fff;
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.chip:hover {
		background: var(--hover);
	}
	.chip.active {
		background: #000;
		border-color: #000;
		color: #fff;
	}
	.sizes input[type='number'] {
		flex: none;
		width: 68px;
		min-height: 34px;
		padding: 4px 8px;
		border-radius: 6px;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	input[type='checkbox'] {
		flex: none;
		width: 16px;
		height: 16px;
		accent-color: #000;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 32px;
		font-size: 13px;
		font-weight: 400;
		cursor: pointer;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.row.single {
		grid-template-columns: 1fr;
	}
	.hint {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--ink-56);
	}
	.notice {
		margin: 10px 0 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--ink-64);
	}
	.error {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--danger);
	}
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 40px;
		padding: 0 16px;
		border: 1px solid transparent;
		border-radius: var(--radius);
		background: transparent;
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
		transition: background-color 120ms ease;
	}
	.btn.primary {
		background: #000;
		color: #fff;
	}
	.btn.primary:hover:not(:disabled) {
		background: rgb(0 0 0 / 82%);
	}
	.btn.primary:disabled {
		background: var(--press);
		color: var(--ink-64);
		cursor: not-allowed;
	}
	.btn.outline {
		background: #fff;
		border-color: var(--line-strong);
	}
	.btn.outline:hover:not(:disabled) {
		background: var(--hover);
	}
	.btn.outline:disabled {
		color: var(--ink-44);
		cursor: not-allowed;
	}
	.btn.block {
		width: 100%;
	}
	details summary {
		font-size: 15px;
		font-weight: 600;
		cursor: pointer;
	}
	details summary::marker {
		color: var(--ink-44);
	}
	details[open] summary {
		margin-bottom: 14px;
	}
	.fields {
		display: grid;
		gap: 12px;
	}
	.fields .field {
		margin-bottom: 0;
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
		justify-content: center;
		width: 100%;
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
		.app-header {
			padding: 16px 20px;
		}
		.app-body {
			grid-template-columns: 1fr;
			gap: 28px;
			padding: 20px;
		}
		.preview {
			padding: 16px;
		}
	}
	@media (max-width: 520px) {
		.tagline {
			display: none;
		}
		.row {
			grid-template-columns: 1fr;
		}
		.btn {
			height: 44px;
		}
		.preview-head {
			align-items: center;
			flex-wrap: wrap;
		}
	}
	@media print {
		.app-header,
		.panel,
		.preview-head {
			display: none;
		}
		.app-body {
			display: block;
			max-width: none;
			margin: 0;
			padding: 0;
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
			align-items: center;
			min-height: calc(var(--page-h, 297mm) - 2 * var(--page-margin, 10mm));
		}
		.sheet-page + .sheet-page {
			break-before: page;
		}
		.empty {
			display: none;
		}
	}
</style>
