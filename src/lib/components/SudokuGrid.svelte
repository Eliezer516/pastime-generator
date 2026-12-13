<script>
	import { sudokuCells } from '#lib/sudoku.js';

	let { puzzle, solution, solutions = false, gridMax = 160 } = $props();

	const cells = $derived(sudokuCells(puzzle, solution, solutions));
</script>

{#if puzzle && solution}
	<div
		class="sudoku"
		style="--grid-max: calc({gridMax}mm * var(--grid-scale, 1))"
		role="img"
		aria-label={solutions ? 'Solución del sudoku' : 'Sudoku de 9 por 9'}
	>
		{#each cells as cell, index}
			{@const col = index % 9}
			{@const row = Math.floor(index / 9)}
			<span
				class="cell"
				class:given={cell.given}
				class:thick-right={col === 2 || col === 5}
				class:thick-bottom={row === 2 || row === 5}
				class:last-col={col === 8}
				class:last-row={row === 8}
			>{cell.value}</span>
		{/each}
	</div>
{:else}
	<p class="empty">No se pudo generar el sudoku.</p>
{/if}

<style>
	.sudoku {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
		width: min(100%, var(--grid-max, 160mm));
		margin-inline: auto;
		background: #fff;
		border: 2px solid var(--ink);
	}
	.cell {
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		border-right: 1px solid var(--ink-44);
		border-bottom: 1px solid var(--ink-44);
		font-size: calc(100cqw / 9 * 0.56);
		font-weight: 400;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.cell.given {
		font-weight: 600;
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
	.empty {
		margin: 0;
		padding: 24px;
		text-align: center;
		font-size: 13px;
		color: var(--ink-56);
		border: 1px solid var(--line);
	}
	@media print {
		.sudoku {
			border-color: var(--ink);
		}
		.cell.thick-right {
			border-right-color: var(--ink);
		}
		.cell.thick-bottom {
			border-bottom-color: var(--ink);
		}
	}
</style>
