<script>
	let { puzzle, solutions = false, gridMax = 160 } = $props();

	const cells = $derived.by(() => {
		if (!puzzle) return [];
		const { size, clueAt, regionOf } = puzzle;
		return Array.from({ length: size * size }, (_, index) => {
			const row = Math.floor(index / size);
			const column = index % size;
			return {
				clue: clueAt[index] || null,
				regionRight:
					solutions && column < size - 1 && regionOf[index] !== regionOf[index + 1],
				regionBottom: solutions && row < size - 1 && regionOf[index] !== regionOf[index + size],
				lastCol: column === size - 1,
				lastRow: row === size - 1
			};
		});
	});
</script>

{#if puzzle}
	<div
		class="shikaku"
		style="--grid-max: calc({gridMax}mm * var(--grid-scale, 1)); --cols: {puzzle.size}"
		role="img"
		aria-label={solutions
			? 'Solución del shikaku: cada rectángulo cumple la pista de área'
			: `Shikaku de ${puzzle.size} por ${puzzle.size} para dividir en rectángulos según las pistas de área`}
	>
		{#each cells as cell}
			<span
				class="cell"
				class:region-right={cell.regionRight}
				class:region-bottom={cell.regionBottom}
				class:last-col={cell.lastCol}
				class:last-row={cell.lastRow}
			>
				{#if cell.clue}<span class="clue">{cell.clue}</span>{/if}
			</span>
		{/each}
	</div>
{:else}
	<p class="empty">No se pudo generar el shikaku.</p>
{/if}

<style>
	.shikaku {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		width: min(100%, var(--grid-max, 160mm));
		margin-inline: auto;
		background: #fff;
		border: 2px solid var(--ink);
	}
	.cell {
		position: relative;
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		border-right: 1px solid var(--ink-44);
		border-bottom: 1px solid var(--ink-44);
		font-size: calc(100cqw / var(--cols) * 0.46);
		font-variant-numeric: tabular-nums;
	}
	.cell.region-right {
		border-right: 2px solid var(--ink);
	}
	.cell.region-bottom {
		border-bottom: 2px solid var(--ink);
	}
	.cell.last-col {
		border-right: 0;
	}
	.cell.last-row {
		border-bottom: 0;
	}
	.empty {
		margin: 0;
		padding: 24px;
		text-align: center;
		font-size: 13px;
		color: var(--ink-56);
		border: 1px solid var(--line);
	}
	@media print {
		.shikaku {
			border-color: var(--ink);
		}
		.cell.region-right,
		.cell.region-bottom {
			border-color: var(--ink);
		}
	}
</style>
