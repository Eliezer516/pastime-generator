<script>
	import { crosswordNumbers } from '#lib/crossword.js';

	let { puzzle, solutions = false, hint = null, gridMax = 160 } = $props();

	const numbers = $derived(crosswordNumbers(puzzle));

	const state = $derived.by(() => {
		const active = puzzle.cells.map((row) => row.map((letter) => Boolean(letter)));
		const filled = puzzle.cells.map((row) => row.map(() => false));

		for (const placement of puzzle.placed) {
			for (let i = 0; i < placement.word.length; i++) {
				const r = placement.r + placement.dr * i;
				const c = placement.c + placement.dc * i;
				active[r][c] = true;
				if (solutions) filled[r][c] = true;
			}
		}

		if (!solutions && hint) {
			for (let i = 0; i < hint.word.length; i++) {
				const r = hint.r + hint.dr * i;
				const c = hint.c + hint.dc * i;
				filled[r][c] = true;
			}
		}

		return { active, filled };
	});

	const on = (r, c) => state.active[r]?.[c] ?? false;
</script>

{#if puzzle.width && puzzle.height}
	<div
		class="grid"
		class:dim={solutions}
		style="--cols: {puzzle.width}; --grid-max: calc({gridMax}mm * var(--grid-scale, 1))"
		aria-hidden="true"
	>
		{#each puzzle.cells as row, r}
			{#each row as letter, c}
				{@const active = state.active[r][c]}
				<span
					class="cell"
					class:blank={!active}
					class:filled={state.filled[r][c]}
					class:hint={state.filled[r][c] && !solutions}
					class:edge-top={active && !on(r - 1, c)}
					class:edge-left={active && !on(r, c - 1)}
				>
					{#if numbers[r][c]}<span class="num">{numbers[r][c]}</span>{/if}
					{state.filled[r][c] ? letter : ''}
				</span>
			{/each}
		{/each}
	</div>
{:else}
	<p class="empty">No se pudo colocar ninguna palabra. Aumenta la cuadrícula o acorta las palabras.</p>
{/if}

<style>
	.grid {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		width: min(100%, var(--grid-max, 100%));
		margin-inline: auto;
	}
	.cell {
		position: relative;
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		background: #fff;
		font-size: calc(100cqw / var(--cols) * 0.55);
		font-weight: 500;
		line-height: 1;
	}
	.cell:not(.blank) {
		border-right: 1px solid var(--ink-44);
		border-bottom: 1px solid var(--ink-44);
	}
	.cell.edge-top {
		border-top: 1px solid var(--ink-44);
	}
	.cell.edge-left {
		border-left: 1px solid var(--ink-44);
	}
	.cell.blank {
		background: transparent;
	}
	.cell.filled {
		font-weight: 600;
	}
	.cell.hint {
		background: var(--wash);
	}
	.num {
		position: absolute;
		top: 2px;
		left: 3px;
		font-size: 0.38em;
		font-weight: 600;
		line-height: 1;
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	.dim .cell {
		color: var(--ink-64);
	}
	.dim .cell.filled {
		color: var(--ink);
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
		.cell:not(.blank) {
			border-color: var(--ink-44);
		}
		.cell.hint {
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
		}
	}
</style>
