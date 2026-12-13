<script>
	let { puzzle, solutions = false, gridMax = 160 } = $props();

	const cells = $derived.by(() => {
		if (!puzzle) return [];
		const { size, cages, cageOf, solution, givens } = puzzle;
		const sumCells = new Set(cages.map((cage) => cage.cells[0]));
		return Array.from({ length: size * size }, (_, index) => {
			const row = Math.floor(index / size);
			const column = index % size;
			const given = givens?.[index] ?? 0;
			return {
				sum: sumCells.has(index) ? cages[cageOf[index]].sum : null,
				value: solutions ? solution[index] : given,
				given: given !== 0,
				cageRight:
					column < size - 1 &&
					column !== 2 &&
					column !== 5 &&
					cageOf[index] !== cageOf[index + 1],
				cageBottom:
					row < size - 1 &&
					row !== 2 &&
					row !== 5 &&
					cageOf[index] !== cageOf[index + size],
				boxRight: column === 2 || column === 5,
				boxBottom: row === 2 || row === 5
			};
		});
	});
</script>

{#if puzzle}
	<div
		class="killer"
		style="--grid-max: calc({gridMax}mm * var(--grid-scale, 1))"
		role="img"
		aria-label={solutions
			? 'Solución del killer sudoku: cada caja suma la cifra indicada'
			: 'Killer sudoku de 9 por 9 con cajas que suman la cifra indicada'}
	>
		{#each cells as cell}
			<span
				class="cell"
				class:given={solutions && cell.given}
				class:cage-right={cell.cageRight}
				class:cage-bottom={cell.cageBottom}
				class:box-right={cell.boxRight}
				class:box-bottom={cell.boxBottom}
			>
				{#if cell.sum !== null}<span class="sum">{cell.sum}</span>{/if}
				{#if cell.value}<span class="num">{cell.value}</span>{/if}
			</span>
		{/each}
	</div>
{:else}
	<p class="empty">No se pudo generar el killer sudoku.</p>
{/if}

<style>
	.killer {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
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
		font-variant-numeric: tabular-nums;
	}
	.cell.cage-right {
		border-right: 1px dashed var(--ink);
	}
	.cell.cage-bottom {
		border-bottom: 1px dashed var(--ink);
	}
	.cell.box-right {
		border-right: 2px solid var(--ink);
	}
	.cell.box-bottom {
		border-bottom: 2px solid var(--ink);
	}
	.sum {
		position: absolute;
		top: 6%;
		left: 8%;
		font-size: calc(100cqw / 9 * 0.23);
		line-height: 1;
	}
	.num {
		margin-top: 14%;
		font-size: calc(100cqw / 9 * 0.48);
		line-height: 1;
	}
	.cell.given .num {
		font-weight: 600;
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
		.killer {
			border-color: var(--ink);
		}
		.cell.cage-right {
			border-right-color: var(--ink);
		}
		.cell.cage-bottom {
			border-bottom-color: var(--ink);
		}
	}
</style>
