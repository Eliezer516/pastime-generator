<script>
	let { puzzle, solutions = false, gridMax = 160 } = $props();

	const cells = $derived.by(() => {
		if (!puzzle) return [];
		const { size, cageOf, clues, solution } = puzzle;
		return Array.from({ length: size * size }, (_, index) => {
			const row = Math.floor(index / size);
			const column = index % size;
			return {
				clue: clues[index],
				value: solutions ? solution[index] : '',
				given: puzzle.cages[cageOf[index]].cells.length === 1,
				thickRight: column === size - 1 || cageOf[index] !== cageOf[index + 1],
				thickBottom: row === size - 1 || cageOf[index] !== cageOf[index + size],
				lastCol: column === size - 1,
				lastRow: row === size - 1
			};
		});
	});
</script>

{#if puzzle}
	<div
		class="calcudoku"
		style="--grid-max: calc({gridMax}mm * var(--grid-scale, 1)); --cols: {puzzle.size}"
		role="img"
		aria-label={solutions
			? 'Solución del calcudoku: cada fila y columna con los números sin repetir'
			: 'Calcudoku con cajas de sumas, restas, multiplicaciones y divisiones'}
	>
		{#each cells as cell}
			<span
				class="cell"
				class:given={cell.given}
				class:thick-right={cell.thickRight}
				class:thick-bottom={cell.thickBottom}
				class:last-col={cell.lastCol}
				class:last-row={cell.lastRow}
			>
				{#if cell.given}
					<span class="given-num">{cell.clue}</span>
				{:else}
					{#if cell.clue}<span class="clue">{cell.clue}</span>{/if}
					{#if solutions}<span class="num">{cell.value}</span>{/if}
				{/if}
			</span>
		{/each}
	</div>
{:else}
	<p class="empty">No se pudo generar el calcudoku.</p>
{/if}

<style>
	.calcudoku {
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
		overflow: hidden;
		border-right: 1px solid var(--ink-44);
		border-bottom: 1px solid var(--ink-44);
		font-variant-numeric: tabular-nums;
	}
	.cell.thick-right {
		border-right: 2px solid var(--ink);
	}
	.cell.thick-bottom {
		border-bottom: 2px solid var(--ink);
	}
	.cell.last-col {
		border-right: 0;
	}
	.cell.last-row {
		border-bottom: 0;
	}
	.clue {
		position: absolute;
		top: 4%;
		left: 7%;
		font-size: calc(100cqw / var(--cols) * 0.24);
		line-height: 1;
	}
	.num {
		margin-top: 12%;
		font-size: calc(100cqw / var(--cols) * 0.46);
		line-height: 1;
	}
	.given-num {
		font-size: calc(100cqw / var(--cols) * 0.5);
		font-weight: 600;
		line-height: 1;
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
		.calcudoku {
			border-color: var(--ink);
		}
		.cell.thick-right,
		.cell.thick-bottom {
			border-color: var(--ink);
		}
	}
</style>
