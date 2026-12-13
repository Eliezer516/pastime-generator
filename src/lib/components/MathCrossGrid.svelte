<script>
	let { puzzle, solutions = false, gridMax = 160 } = $props();

	const glyph = (value) => (value === '-' ? '−' : value);
</script>

{#if puzzle}
	<div
		class="mathcross"
		style="--cols: {puzzle.width}; --aspect: {puzzle.width / puzzle.height}; --grid-max: calc({gridMax}mm * var(--grid-scale, 1))"
		role="img"
		aria-label={solutions
			? 'Solución del crucigrama matemático: todas las casillas completas y las operaciones correctas'
			: 'Crucigrama matemático con ecuaciones horizontales y verticales entrelazadas'}
	>
		{#each puzzle.cells as row}
			{#each row as cell}
				{#if cell?.type === 'number'}
					<span class="cell number" class:given={cell.given}>
						{solutions || cell.given ? cell.value : ''}
					</span>
				{:else if cell?.type === 'operator'}
					<span class="cell symbol">{glyph(cell.value)}</span>
				{:else if cell?.type === 'equals'}
					<span class="cell symbol">=</span>
				{:else}
					<span class="cell blank"></span>
				{/if}
			{/each}
		{/each}
	</div>
{:else}
	<p class="empty">No se pudo generar el crucigrama matemático.</p>
{/if}

<style>
	.mathcross {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		width: min(100%, var(--grid-max, 160mm));
		margin-inline: auto;
	}
	.cell {
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.number {
		background: #fff;
		border: 1.5px solid var(--ink);
		font-size: calc(100cqw / var(--cols) * 0.44);
		font-weight: 500;
	}
	.number.given {
		font-weight: 650;
	}
	.symbol {
		font-size: calc(100cqw / var(--cols) * 0.46);
		font-weight: 500;
	}
	.blank {
		visibility: hidden;
	}
	.empty {
		margin: 0;
		padding: 24px;
		text-align: center;
		font-size: 13px;
		color: var(--ink-56);
		border: 1px solid var(--line);
	}
	@media screen {
		.mathcross {
			--fit: min(100cqw, var(--grid-max, 160mm), calc(100cqh * var(--aspect, 1)));
			width: var(--fit);
		}
	}
	@media print {
		.number {
			border-width: 1.2px;
		}
	}
</style>
