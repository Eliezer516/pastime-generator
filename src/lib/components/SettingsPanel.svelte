<script>
	import PuzzleOptions from './PuzzleOptions.svelte';
	import WordsEditor from './WordsEditor.svelte';
	import AiWordsForm from './AiWordsForm.svelte';
	import { isWordMode } from '#lib/booklet.js';

	let {
		title = $bindable(),
		mode = $bindable(),
		paperId = $bindable(),
		difficulty = $bindable(),
		sudokuLevel = $bindable(),
		killerLevel = $bindable(),
		kakuroSize = $bindable(),
		calcudokuSize = $bindable(),
		calcudokuLevel = $bindable(),
		shikakuSize = $bindable(),
		mazeSize = $bindable(),
		mazeLevel = $bindable(),
		mathLevel = $bindable(),
		autoGrid = $bindable(),
		manualSize = $bindable(),
		puzzleCount = $bindable(),
		perSheet = $bindable(1),
		margin = $bindable('auto'),
		booklet = $bindable(false),
		guideHorizontal = $bindable(false),
		guideVertical = $bindable(false),
		withAnswers = $bindable(),
		withHint = $bindable(),
		wordsText = $bindable(),
		provider = $bindable(),
		baseUrl = $bindable(),
		model = $bindable(),
		apiKey = $bindable(),
		theme = $bindable(),
		count = $bindable(),
		effectiveSize,
		puzzleTotal,
		sheetCount,
		wordPuzzleCount,
		words,
		unplacedWords,
		crowdedPaper,
		paperLabel,
		onModeChange
	} = $props();

	const hasAI = $derived(booklet ? wordPuzzleCount > 0 : isWordMode(mode));
	const TABS = [
		{ id: 'ajustes', label: 'Configuración' },
		{ id: 'ia', label: 'Palabras con IA' }
	];

	let tab = $state('ajustes');

	// Sin páginas de palabras no hay nada que generar con IA.
	$effect(() => {
		if (!hasAI) tab = 'ajustes';
	});

	function selectTab(id, focus = false) {
		tab = id;
		if (focus) document.getElementById(`settings-tab-${id}`)?.focus();
	}

	function onTabKey(event) {
		const current = TABS.findIndex((item) => item.id === tab);
		let next = null;
		if (event.key === 'ArrowRight') next = (current + 1) % TABS.length;
		else if (event.key === 'ArrowLeft') next = (current - 1 + TABS.length) % TABS.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = TABS.length - 1;
		if (next === null) return;
		event.preventDefault();
		selectTab(TABS[next].id, true);
	}
</script>

<aside class="panel" aria-label="Ajustes">
	{#if hasAI}
		<div class="tabs" role="tablist" aria-label="Secciones de configuración">
			{#each TABS as item (item.id)}
				<button
					class="tab"
					type="button"
					role="tab"
					id="settings-tab-{item.id}"
					aria-selected={tab === item.id}
					aria-controls="settings-panel-{item.id}"
					tabindex={tab === item.id ? 0 : -1}
					onclick={() => selectTab(item.id)}
					onkeydown={onTabKey}
				>
					{item.label}
				</button>
			{/each}
		</div>
	{/if}

	<div
		class="tab-panel"
		id="settings-panel-ajustes"
		role={hasAI ? 'tabpanel' : undefined}
		aria-labelledby={hasAI ? 'settings-tab-ajustes' : undefined}
		hidden={hasAI && tab !== 'ajustes'}
	>
		<PuzzleOptions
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
			{effectiveSize}
			{sheetCount}
			{onModeChange}
		/>

		{#if hasAI}
			<WordsEditor
				bind:wordsText
				bind:count
				{words}
				{mode}
				{booklet}
				puzzleTotal={wordPuzzleCount}
				{unplacedWords}
				{crowdedPaper}
				{paperLabel}
			/>
		{/if}
	</div>

	{#if hasAI}
		<div
			class="tab-panel"
			id="settings-panel-ia"
			role="tabpanel"
			aria-labelledby="settings-tab-ia"
			hidden={tab !== 'ia'}
		>
			<AiWordsForm
				bind:wordsText
				bind:provider
				bind:baseUrl
				bind:model
				bind:apiKey
				bind:theme
				{count}
				{mode}
				{booklet}
				puzzleTotal={wordPuzzleCount}
			/>
		</div>
	{/if}
</aside>

<style>
	.tabs {
		display: flex;
		gap: 4px;
		margin-bottom: 20px;
		border-bottom: 1px solid var(--line);
	}
	.tab {
		min-height: 40px;
		padding: 0 10px;
		background: none;
		border: 0;
		border-bottom: 2px solid transparent;
		margin-bottom: -1px;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink-56);
	}
	.tab:hover {
		color: var(--ink);
	}
	.tab[aria-selected='true'] {
		color: var(--ink);
		border-bottom-color: var(--ink);
	}
	.tab-panel[hidden] {
		display: none;
	}

	.panel {
		min-width: 0;
	}

	@media print {
		.panel {
			display: none !important;
		}
	}
</style>
