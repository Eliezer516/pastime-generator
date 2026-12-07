<script>
	import { PAPERS } from '#lib/paper.js';
	import { SUDOKU_LEVELS } from '#lib/sudoku.js';
	import { KAKURO_SIZES } from '#lib/kakuro.js';
	import { mm, puzzleNoun, puzzleNounPlural } from '#lib/format.js';
	import { PER_SHEET_OPTIONS } from '#lib/layout.js';

	const GRID_PRESETS = [8, 10, 12, 15, 18, 20, 24];

	let {
		title = $bindable('Sopa de letras'),
		mode = $bindable('sopa'),
		paperId = $bindable('a4'),
		difficulty = $bindable('normal'),
		sudokuLevel = $bindable('easy'),
		kakuroSize = $bindable(10),
		autoGrid = $bindable(true),
		manualSize = $bindable(15),
		puzzleCount = $bindable(1),
		perSheet = $bindable(1),
		withAnswers = $bindable(false),
		withHint = $bindable(false),
		effectiveSize,
		sheetCount,
		onModeChange
	} = $props();

	function toggleAuto(event) {
		autoGrid = event.currentTarget.checked;
		if (!autoGrid) manualSize = effectiveSize;
	}

	function applySize(value) {
		manualSize = Math.min(24, Math.max(8, Math.round(Number(value) || effectiveSize)));
		autoGrid = false;
	}
</script>

<section class="group">
	<h2>Hoja</h2>

	<div class="field">
		<label for="mode">Tipo de puzle</label>
		<select id="mode" value={mode} onchange={(event) => onModeChange(event.currentTarget.value)}>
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
		<p class="hint">Opcional. Si lo dejas vacío, la hoja se imprime sin título.</p>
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

	<div class="row">
		<div class="field">
			<label for="sheets">Hojas</label>
			<input
				id="sheets"
				type="number"
				min="1"
				max="12"
				bind:value={puzzleCount}
				onchange={() => (puzzleCount = sheetCount)}
			/>
		</div>
		<div class="field">
			<label for="per-sheet">Puzles por hoja</label>
			<select id="per-sheet" bind:value={perSheet}>
				{#each PER_SHEET_OPTIONS as option}
					<option value={option}>{option}</option>
				{/each}
			</select>
		</div>
	</div>
	<p class="hint">
		{#if mode === 'sudoku' || mode === 'kakuro'}
			Cada {puzzleNoun(mode)} se genera al momento y es distinto.
		{:else}
			Las palabras se reparten entre {mode === 'crucigrama' ? 'los crucigramas' : 'las sopas'},
			sin repetir.
		{/if}
		{#if perSheet > 1}
			Cada hoja lleva {perSheet} {puzzleNounPlural(mode)}.
		{/if}
	</p>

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
