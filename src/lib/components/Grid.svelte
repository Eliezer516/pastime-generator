<script>
	let { grid, size, answers = null, dim = false } = $props();
</script>

<div class="grid" class:dim style="--n: {size}" aria-hidden="true">
	{#each grid as row, r}
		{#each row as letter, c}
			<span class="cell" class:solved={answers?.has(`${r},${c}`)}>{letter}</span>
		{/each}
	{/each}
</div>

<style>
	.grid {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--n), 1fr);
		width: min(100%, var(--grid-max, 100%));
		margin-inline: auto;
		border-top: 1px solid var(--line);
		border-left: 1px solid var(--line);
	}
	.cell {
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		border-right: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
		font-size: calc(100cqw / var(--n) * 0.55);
		font-weight: 500;
		line-height: 1;
	}
	.dim .cell {
		color: var(--ink-56);
	}
	.cell.solved {
		background: rgb(0 0 0 / 20%);
		color: var(--ink);
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.12em;
	}
	@media print {
		.grid {
			border-color: var(--line-strong);
		}
		.cell {
			border-color: var(--line-strong);
		}
	}
</style>
