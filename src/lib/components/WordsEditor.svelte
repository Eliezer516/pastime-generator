<script>
	import { clampWordsPerPuzzle, WORDS_PER_SHEET } from '#lib/wordsearch.js';
	import { plural, puzzleNoun, puzzleNounPlural } from '#lib/format.js';

	let {
		wordsText = $bindable(),
		count = $bindable(12),
		words,
		mode,
		booklet = false,
		puzzleTotal,
		unplacedWords,
		crowdedPaper,
		paperLabel
	} = $props();

	const perPuzzleWords = $derived(clampWordsPerPuzzle(count));
	const usableWords = $derived(words.slice(0, puzzleTotal * perPuzzleWords));
	const skippedWords = $derived(words.slice(puzzleTotal * perPuzzleWords));
</script>

<section class="group">
	<div class="group-head">
		<h2 id="words-title">Palabras</h2>
		<span class="meta">{plural(words.length, 'palabra', 'palabras')}</span>
	</div>
	<div class="field">
		<label for="word-count">
			{booklet ? 'Palabras por puzle de palabras' : `Palabras por ${puzzleNoun(mode)}`}
		</label>
		<input
			id="word-count"
			type="number"
			min="4"
			max={WORDS_PER_SHEET}
			bind:value={count}
			onchange={() => (count = clampWordsPerPuzzle(count))}
		/>
		<p class="hint">
			Cuántas palabras usa cada puzle. También es la cantidad que se pide a la IA al crear la
			lista.
		</p>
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
		{#if booklet}
			Se reparten entre los puzles de sopas y crucigramas del modo variado.
		{:else}
			Se reparten entre {mode === 'crucigrama' ? 'los crucigramas' : 'las sopas'}.
		{/if}
	</p>
	{#if words.length && words.length < puzzleTotal}
		<p class="notice" role="status">
			{#if booklet}
				Con {plural(puzzleTotal, 'puzle de palabras', 'puzles de palabras')} necesitas al menos
				{puzzleTotal} palabras. Añade más o reduce las hojas.
			{:else}
				Con {plural(puzzleTotal, puzzleNoun(mode), puzzleNounPlural(mode))} necesitas al menos
				{puzzleTotal} palabras. Añade más o reduce la cantidad.
			{/if}
		</p>
	{:else if words.length < puzzleTotal * perPuzzleWords}
		<p class="notice" role="status">
			Para {plural(puzzleTotal, booklet ? 'puzle de palabras' : puzzleNoun(mode), booklet
				? 'puzles de palabras'
				: puzzleNounPlural(mode))} con {perPuzzleWords} palabras por puzle necesitas {puzzleTotal *
				perPuzzleWords}. Con las {words.length} disponibles, cada puzle usará menos.
		</p>
	{/if}
	{#if skippedWords.length}
		<p class="notice" role="status">
			{#if booklet}
				Cada puzle de palabras admite {perPuzzleWords} palabras. Se usarán {usableWords.length} de
				{words.length}.
			{:else}
				Cada {puzzleNoun(mode)} admite {perPuzzleWords} palabras. Se usarán {usableWords.length} de
				{words.length}.
			{/if}
		</p>
	{/if}
	{#if unplacedWords.length}
		<p class="notice" role="status">
			No se pudieron cruzar: {unplacedWords.join(', ')}.
			{#if booklet}
				Acorta las palabras o reduce las hojas.
			{:else if mode === 'sopa'}
				Aumenta la cuadrícula o acorta las palabras.
			{:else}
				Acorta las palabras o reduce la cantidad.
			{/if}
		</p>
	{/if}
	{#if crowdedPaper}
		<p class="notice" role="status">
			En {paperLabel} caben unas 24 palabras. Para una lista más larga, elige un papel mayor.
		</p>
	{/if}
</section>
