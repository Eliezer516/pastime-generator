<script>
	import PuzzleOptions from './PuzzleOptions.svelte';
	import WordsEditor from './WordsEditor.svelte';
	import AiWordsForm from './AiWordsForm.svelte';

	let {
		title = $bindable(),
		mode = $bindable(),
		paperId = $bindable(),
		difficulty = $bindable(),
		sudokuLevel = $bindable(),
		kakuroSize = $bindable(),
		autoGrid = $bindable(),
		manualSize = $bindable(),
		puzzleCount = $bindable(),
		perSheet = $bindable(1),
		booklet = $bindable(false),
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
</script>

<aside class="panel" aria-label="Ajustes">
	<PuzzleOptions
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
		bind:booklet
		bind:withAnswers
		bind:withHint
		{effectiveSize}
		{sheetCount}
		{onModeChange}
	/>

	{#if booklet ? wordPuzzleCount > 0 : mode !== 'sudoku' && mode !== 'kakuro'}
		<WordsEditor
			bind:wordsText
			{words}
			{mode}
			{booklet}
			puzzleTotal={wordPuzzleCount}
			{unplacedWords}
			{crowdedPaper}
			{paperLabel}
		/>
		<AiWordsForm
			bind:wordsText
			bind:provider
			bind:baseUrl
			bind:model
			bind:apiKey
			bind:theme
			bind:count
			{mode}
			{booklet}
			puzzleTotal={wordPuzzleCount}
		/>
	{/if}
</aside>

<style>
	@media print {
		.panel {
			display: none;
		}
	}
</style>
