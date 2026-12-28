<script>
	import { PAPERS } from '#lib/paper.js';
	import { SUDOKU_LEVELS } from '#lib/sudoku.js';
	import { KILLER_LEVELS } from '#lib/killer.js';
	import { KAKURO_SIZES } from '#lib/kakuro.js';
	import { CALCUDOKU_LEVELS, CALCUDOKU_SIZES } from '#lib/calcudoku.js';
	import { SHIKAKU_SIZES } from '#lib/shikaku.js';
	import { MAZE_LEVELS, MAZE_SIZES } from '#lib/maze.js';
	import { MATH_LEVELS } from '#lib/mathcross.js';
	import {
		BOOKLET_TITLE,
		MODES,
		defaultTitle,
		isModeDefaultTitle,
		mm,
		puzzleNoun,
		puzzleNounPlural,
		sheetName
	} from '#lib/format.js';
	import { PER_SHEET_OPTIONS, showsCutGuides } from '#lib/layout.js';
	import { bookletKinds } from '#lib/booklet.js';

	const GRID_PRESETS = [8, 10, 12, 15, 18, 20, 24];

	let {
		title = $bindable('Sopa de letras'),
		mode = $bindable('sopa'),
		paperId = $bindable('a4'),
		difficulty = $bindable('normal'),
		sudokuLevel = $bindable('easy'),
		killerLevel = $bindable('medio'),
		kakuroSize = $bindable(10),
		calcudokuSize = $bindable(6),
		calcudokuLevel = $bindable('medio'),
		shikakuSize = $bindable(8),
		mazeSize = $bindable(12),
		mazeLevel = $bindable('medio'),
		mathLevel = $bindable('medio'),
		autoGrid = $bindable(true),
		manualSize = $bindable(15),
		puzzleCount = $bindable(1),
		perSheet = $bindable(1),
		margin = $bindable(10),
		booklet = $bindable(false),
		guideHorizontal = $bindable(false),
		guideVertical = $bindable(false),
		withAnswers = $bindable(false),
		withHint = $bindable(false),
		effectiveSize,
		sheetCount,
		onModeChange
	} = $props();

	const paperEntries = Object.entries(PAPERS);
	const cutGuides = $derived(showsCutGuides(perSheet));
	const variadoHasSopa = $derived(
		booklet && bookletKinds(mode, sheetCount * perSheet).includes('sopa')
	);

	function toggleAuto(event) {
		autoGrid = event.currentTarget.checked;
		if (!autoGrid) manualSize = effectiveSize;
	}

	function enableBooklet() {
		booklet = true;
		if (isModeDefaultTitle(title) || title === 'Folleto de puzles') title = BOOKLET_TITLE;
	}

	function disableBooklet() {
		booklet = false;
		if (title === BOOKLET_TITLE) title = defaultTitle(mode);
	}

	function chooseType(value) {
		if (value === 'variado') {
			if (!booklet) enableBooklet();
			return;
		}
		if (booklet) disableBooklet();
		onModeChange(value);
	}

	function applySize(value) {
		manualSize = Math.min(24, Math.max(8, Math.round(Number(value) || effectiveSize)));
		autoGrid = false;
	}

	function applyMargin(event) {
		const input = event.currentTarget;
		const numeric = Number(input.value);
		if (input.value.trim() !== '' && Number.isFinite(numeric)) {
			margin = Math.min(40, Math.max(0, Math.round(numeric)));
		}
		input.value = String(margin);
	}
</script>

<section class="group">
	<h2>Hoja</h2>

	<div class="field">
		<label for="mode">Tipo de puzle</label>
		<select
			id="mode"
			value={booklet ? 'variado' : mode}
			onchange={(event) => chooseType(event.currentTarget.value)}
		>
			{#each MODES as type}
				<option value={type}>{sheetName(type)}</option>
			{/each}
			<option value="variado">Variado</option>
		</select>
		{#if booklet}
			<p class="hint">
				Puzles variados en cualquier tamaño de papel. Elige cuántos caben en cada hoja.
			</p>
		{:else if mode === 'crucigrama'}
			<p class="hint">Solo palabras cruzadas, sin preguntas.</p>
		{:else if mode === 'sudoku'}
			<p class="hint">Cuadrícula de 9 × 9 con solución.</p>
		{:else if mode === 'killer'}
			<p class="hint">Cuadrícula de 9 × 9 con cajas que suman la cifra indicada.</p>
		{:else if mode === 'kakuro'}
			<p class="hint">Sumas en filas y columnas sin repetir del 1 al 9.</p>
		{:else if mode === 'calcudoku'}
			<p class="hint">Cada caja indica la operación y el resultado que debe alcanzar.</p>
		{:else if mode === 'shikaku'}
			<p class="hint">Divide la cuadrícula en rectángulos: cada pista indica su área.</p>
		{:else if mode === 'laberinto'}
			<p class="hint">Entrada arriba a la izquierda y salida abajo a la derecha.</p>
		{:else if mode === 'mathcross'}
			<p class="hint">Ecuaciones cruzadas con sumas, restas, multiplicaciones y divisiones.</p>
		{/if}
	</div>

	{#if booklet}
		<div class="field">
			<label for="booklet-start">Primer puzle</label>
			<select
				id="booklet-start"
				value={mode}
				onchange={(event) => onModeChange(event.currentTarget.value)}
			>
				{#each MODES as type}
					<option value={type}>{sheetName(type)}</option>
				{/each}
			</select>
			<p class="hint">
				Combina sopas, crucigramas, sudokus, killer sudokus, kakuros, calcudokus, shikakus,
				laberintos y crucigramas matemáticos en secuencia, empezando por este tipo.
			</p>
		</div>
	{/if}

	<div class="field">
		<label for="title">Título</label>
		<input id="title" bind:value={title} maxlength="60" />
		<p class="hint">Opcional. Si lo dejas vacío, la hoja se imprime sin título.</p>
	</div>

	<div class="row" class:single={booklet || mode === 'crucigrama'}>
		<div class="field">
			<label for="paper">Tamaño</label>
			<select id="paper" bind:value={paperId}>
				{#each paperEntries as [id, size]}
					<option value={id}>{size.label} · {mm(size.w)} × {mm(size.h)} mm</option>
				{/each}
			</select>
		</div>
		{#if !booklet && mode === 'sopa'}
			<div class="field">
				<label for="difficulty">Dificultad</label>
				<select id="difficulty" bind:value={difficulty}>
					<option value="facil">Fácil</option>
					<option value="normal">Normal</option>
					<option value="dificil">Difícil</option>
				</select>
			</div>
		{:else if !booklet && mode === 'sudoku'}
			<div class="field">
				<label for="sudoku-level">Dificultad</label>
				<select id="sudoku-level" bind:value={sudokuLevel}>
					{#each SUDOKU_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
		{:else if !booklet && mode === 'killer'}
			<div class="field">
				<label for="killer-level">Dificultad</label>
				<select id="killer-level" bind:value={killerLevel}>
					{#each KILLER_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
		{:else if !booklet && mode === 'kakuro'}
			<div class="field">
				<label for="kakuro-size">Cuadrícula</label>
				<select id="kakuro-size" bind:value={kakuroSize}>
					{#each KAKURO_SIZES as size}
						<option value={size.id}>{size.label}</option>
					{/each}
				</select>
			</div>
		{:else if !booklet && mode === 'calcudoku'}
			<div class="field">
				<label for="calcudoku-level">Dificultad</label>
				<select id="calcudoku-level" bind:value={calcudokuLevel}>
					{#each CALCUDOKU_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
		{:else if !booklet && mode === 'shikaku'}
			<div class="field">
				<label for="shikaku-size">Cuadrícula</label>
				<select id="shikaku-size" bind:value={shikakuSize}>
					{#each SHIKAKU_SIZES as size}
						<option value={size.id}>{size.label}</option>
					{/each}
				</select>
			</div>
		{:else if !booklet && mode === 'laberinto'}
			<div class="field">
				<label for="maze-level">Dificultad</label>
				<select id="maze-level" bind:value={mazeLevel}>
					{#each MAZE_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
		{:else if !booklet && mode === 'mathcross'}
			<div class="field">
				<label for="math-level">Dificultad</label>
				<select id="math-level" bind:value={mathLevel}>
					{#each MATH_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
		{/if}
	</div>

	<div class="field">
		<label for="margin">Margen de cada puzle</label>
		<div class="margin-row">
			<input
				id="margin"
				type="range"
				min="0"
				max="40"
				step="1"
				value={margin}
				oninput={(event) => (margin = Number(event.currentTarget.value))}
			/>
			<span class="margin-unit">
				<input
					type="number"
					min="0"
					max="40"
					step="1"
					value={margin}
					aria-label="Valor manual del margen en milímetros"
					onchange={applyMargin}
				/>
				<span aria-hidden="true">mm</span>
			</span>
		</div>
		<p class="hint">Espacio en blanco alrededor de cada puzle, también entre puzles.</p>
	</div>

	{#if booklet}
		<div class="row">
			<div class="field">
				<label for="difficulty">Dificultad de sopas</label>
				<select id="difficulty" bind:value={difficulty}>
					<option value="facil">Fácil</option>
					<option value="normal">Normal</option>
					<option value="dificil">Difícil</option>
				</select>
			</div>
			<div class="field">
				<label for="sudoku-level">Dificultad de sudokus</label>
				<select id="sudoku-level" bind:value={sudokuLevel}>
					{#each SUDOKU_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
		</div>
		<div class="row">
			<div class="field">
				<label for="killer-level">Dificultad de killer sudokus</label>
				<select id="killer-level" bind:value={killerLevel}>
					{#each KILLER_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
			<div class="field">
				<label for="kakuro-size">Cuadrícula de kakuros</label>
				<select id="kakuro-size" bind:value={kakuroSize}>
					{#each KAKURO_SIZES as size}
						<option value={size.id}>{size.label}</option>
					{/each}
				</select>
			</div>
		</div>
		<div class="row">
			<div class="field">
				<label for="calcudoku-level">Dificultad de calcudokus</label>
				<select id="calcudoku-level" bind:value={calcudokuLevel}>
					{#each CALCUDOKU_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
			<div class="field">
				<label for="calcudoku-size">Cuadrícula de calcudokus</label>
				<select id="calcudoku-size" bind:value={calcudokuSize}>
					{#each CALCUDOKU_SIZES as size}
						<option value={size.id}>{size.label}</option>
					{/each}
				</select>
			</div>
		</div>
		<div class="field">
			<label for="shikaku-size">Cuadrícula de shikakus</label>
			<select id="shikaku-size" bind:value={shikakuSize}>
				{#each SHIKAKU_SIZES as size}
					<option value={size.id}>{size.label}</option>
				{/each}
			</select>
		</div>
		<div class="row">
			<div class="field">
				<label for="maze-level">Dificultad de laberintos</label>
				<select id="maze-level" bind:value={mazeLevel}>
					{#each MAZE_LEVELS as level}
						<option value={level.id}>{level.label}</option>
					{/each}
				</select>
			</div>
			<div class="field">
				<label for="maze-size">Cuadrícula de laberintos</label>
				<select id="maze-size" bind:value={mazeSize}>
					{#each MAZE_SIZES as size}
						<option value={size.id}>{size.label}</option>
					{/each}
				</select>
			</div>
		</div>
		<div class="field">
			<label for="math-level">Dificultad de crucigramas matemáticos</label>
			<select id="math-level" bind:value={mathLevel}>
				{#each MATH_LEVELS as level}
					<option value={level.id}>{level.label}</option>
				{/each}
			</select>
		</div>
	{/if}

	{#if mode === 'sopa' || variadoHasSopa}
		<div class="field">
			<div class="field-head">
				<label for="grid">{booklet ? 'Cuadrícula de sopas' : 'Cuadrícula'}</label>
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
	{:else if !booklet && mode === 'crucigrama'}
		<p class="hint">La cuadrícula se ajusta sola a las palabras de cada crucigrama.</p>
	{:else if !booklet && mode === 'calcudoku'}
		<div class="field">
			<label for="calcudoku-size">Cuadrícula</label>
			<select id="calcudoku-size" bind:value={calcudokuSize}>
				{#each CALCUDOKU_SIZES as size}
					<option value={size.id}>{size.label}</option>
				{/each}
			</select>
		</div>
	{:else if !booklet && mode === 'laberinto'}
		<div class="field">
			<label for="maze-size">Cuadrícula</label>
			<select id="maze-size" bind:value={mazeSize}>
				{#each MAZE_SIZES as size}
					<option value={size.id}>{size.label}</option>
				{/each}
			</select>
		</div>
	{:else if !booklet && mode === 'mathcross'}
		<p class="hint">
			La cuadrícula se ajusta sola a las ecuaciones de cada crucigrama. Cada ecuación usa dos
			operandos y su resultado.
		</p>
	{/if}

	<div class="row">
		<div class="field">
			<label for="sheets">Hojas</label>
			<input
				id="sheets"
				type="number"
				min="1"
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

	{#if cutGuides}
		<div class="field">
			<span id="cut-guides-label" class="group-label">Guías para recortar</span>
			<div class="row" role="group" aria-labelledby="cut-guides-label">
				<label class="check">
					<input type="checkbox" bind:checked={guideHorizontal} />
					Línea horizontal
				</label>
				<label class="check">
					<input type="checkbox" bind:checked={guideVertical} />
					Línea vertical
				</label>
			</div>
			<p class="hint">
				Añade una línea discontinua por el centro. La horizontal divide la hoja en dos mitades
				superior e inferior; la vertical, en izquierda y derecha.
			</p>
		</div>
	{/if}

	<p class="hint">
		{#if booklet}
			{sheetCount} {sheetCount === 1 ? 'hoja' : 'hojas'} con puzles variados. Las palabras se
			reparten entre las sopas y los crucigramas.
		{:else if mode === 'sudoku' || mode === 'killer' || mode === 'kakuro' || mode === 'calcudoku' || mode === 'shikaku' || mode === 'laberinto' || mode === 'mathcross'}
			Cada {puzzleNoun(mode)} se genera al momento y es distinto.
		{:else}
			Las palabras se reparten entre {mode === 'crucigrama' ? 'los crucigramas' : 'las sopas'},
			sin repetir.
		{/if}
		{#if perSheet > 1}
			Cada hoja lleva {booklet
				? `${perSheet} puzles`
				: `${perSheet} ${puzzleNounPlural(mode)}`}.
		{/if}
	</p>

	{#if booklet || mode === 'crucigrama'}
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

<style>
	.group-label {
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-64);
	}
	.margin-row {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.margin-row input[type='range'] {
		flex: 1;
		min-width: 0;
		height: 24px;
		margin: 0;
		accent-color: var(--ink);
	}
	.margin-unit {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 13px;
		color: var(--ink-64);
	}
	.margin-row .margin-unit input[type='number'] {
		width: 64px;
		min-height: 34px;
		padding: 4px 8px;
		border-radius: 6px;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
</style>
