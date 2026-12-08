<script>
	import { PRESETS, generateWords } from '#lib/ai.js';
	import { MAX_WORDS, WORDS_PER_SHEET } from '#lib/wordsearch.js';
	import { plural, puzzleNoun, puzzleNounPlural } from '#lib/format.js';

	let {
		wordsText = $bindable(),
		provider = $bindable('openai'),
		baseUrl = $bindable(''),
		model = $bindable(''),
		apiKey = $bindable(''),
		theme = $bindable(''),
		count = $bindable(12),
		mode,
		booklet = false,
		puzzleTotal
	} = $props();

	let busy = $state(false);
	let error = $state('');
	let status = $state('');

	const total = $derived(Math.min(MAX_WORDS, Math.max(4, Number(count) || 12) * puzzleTotal));
	const target = $derived(
		booklet
			? plural(puzzleTotal, 'puzle de palabras', 'puzles de palabras')
			: plural(puzzleTotal, puzzleNoun(mode), puzzleNounPlural(mode))
	);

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
		busy = true;
		error = '';
		status = '';
		try {
			const list = await generateWords({ baseUrl, model, apiKey, theme, count: total });
			wordsText = list.join('\n');
			if (list.length < puzzleTotal) {
				status = `${plural(list.length, 'palabra añadida', 'palabras añadidas')}. La IA no dio palabras suficientes para ${target}; añade más o reduce la cantidad.`;
			} else {
				status = `${plural(list.length, 'palabra añadida', 'palabras añadidas')}${puzzleTotal > 1 ? ` para ${target}` : ''}.`;
			}
		} catch (problem) {
			error = problem instanceof Error ? problem.message : 'No se pudieron generar las palabras.';
		} finally {
			busy = false;
		}
	}
</script>

<section class="group">
	<details open>
		<summary>Crear palabras con IA</summary>
		<form class="fields" onsubmit={createWithAI} aria-busy={busy}>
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
					<label for="count">
						{booklet ? 'Palabras por puzle de palabras' : `Palabras por ${puzzleNoun(mode)}`}
					</label>
					<input
						id="count"
						type="number"
						min="4"
						max={WORDS_PER_SHEET}
						bind:value={count}
						onchange={() =>
							(count = Math.min(WORDS_PER_SHEET, Math.max(4, Math.round(Number(count) || 12))))}
					/>
				</div>
			</div>

			<p class="hint">Se pedirán {total} palabras en total para {target}.</p>

			<button class="btn outline block" type="submit" disabled={busy}>
				{busy ? 'Creando…' : 'Crear palabras'}
			</button>

			{#if error}<p class="error" role="alert">{error}</p>{/if}
			{#if status}<p class="hint" role="status">{status}</p>{/if}
		</form>
	</details>
</section>
