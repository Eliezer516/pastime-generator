<script>
	let { puzzle, solutions = false, gridMax = 160 } = $props();
</script>

{#if puzzle}
	<div
		class="kakuro"
		style="--grid-max: calc({gridMax}mm * var(--grid-scale, 1)); --cols: {puzzle.width}"
		role="img"
		aria-label={solutions ? 'Solución del kakuro' : 'Kakuro con sumas en filas y columnas'}
	>
		{#each puzzle.board as row}
			{#each row as cell}
				{#if cell.type === 'hint'}
					<span class="cell hint" class:edge={cell.border}>
						{#if cell.hintH}<span class="clue h">{cell.hintH}</span>{/if}
						{#if cell.hintV}<span class="clue v">{cell.hintV}</span>{/if}
					</span>
				{:else}
					<span class="cell num">{solutions ? cell.value : ''}</span>
				{/if}
			{/each}
		{/each}
	</div>
{:else}
	<p class="empty">No se pudo generar el kakuro.</p>
{/if}

<style>
	.kakuro {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		width: min(100%, var(--grid-max, 160mm));
		margin-inline: auto;
		background: #fff;
		border: 2px solid var(--ink);
	}
	.cell {
		aspect-ratio: 1;
		position: relative;
		display: grid;
		place-items: center;
		overflow: hidden;
		border-right: 1px solid var(--ink-44);
		border-bottom: 1px solid var(--ink-44);
		font-variant-numeric: tabular-nums;
	}
	.hint {
		background: var(--wash);
	}
	.hint::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		width: 141.5%;
		border-top: 1px solid var(--ink-44);
		transform: rotate(45deg);
		transform-origin: 0 0;
	}
	.clue {
		position: absolute;
		z-index: 1;
		font-size: calc(100cqw / var(--cols) * 0.26);
		line-height: 1;
	}
	.clue.h {
		top: 5%;
		right: 9%;
	}
	.clue.v {
		bottom: 5%;
		left: 9%;
	}
	.num {
		font-size: calc(100cqw / var(--cols) * 0.5);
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
		.kakuro {
			border-color: var(--ink);
		}
		.hint {
			background: #fff;
		}
	}
</style>
