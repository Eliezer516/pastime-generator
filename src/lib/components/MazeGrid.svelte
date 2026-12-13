<script>
	let { puzzle, solutions = false, gridMax = 160 } = $props();

	// Cada muro se dibuja una sola vez: los horizontales desde la fila de
	// arriba y los verticales desde la columna de la izquierda.
	const wallPath = $derived.by(() => {
		if (!puzzle) return '';
		const parts = [];
		for (let row = 0; row < puzzle.height; row++) {
			for (let col = 0; col < puzzle.width; col++) {
				const wall = puzzle.walls[row][col];
				if (wall.up) parts.push(`M${col} ${row}h1`);
				if (wall.left) parts.push(`M${col} ${row}v1`);
				if (row === puzzle.height - 1 && wall.down) parts.push(`M${col} ${row + 1}h1`);
				if (col === puzzle.width - 1 && wall.right) parts.push(`M${col + 1} ${row}v1`);
			}
		}
		return parts.join(' ');
	});

	const solutionPoints = $derived(
		puzzle
			? [
					`${puzzle.start.column + 0.5},-0.25`,
					...puzzle.path.map(({ row, column }) => `${column + 0.5},${row + 0.5}`),
					`${puzzle.goal.column + 0.5},${puzzle.height + 0.25}`
				].join(' ')
			: ''
	);
</script>

{#if puzzle}
	<div
		class="maze"
		style="--grid-max: calc({gridMax}mm * var(--grid-scale, 1))"
		role="img"
		aria-label={solutions
			? 'Solución del laberinto: camino desde la entrada hasta la salida'
			: 'Laberinto con entrada arriba a la izquierda y salida abajo a la derecha'}
	>
		<svg viewBox="0 0 {puzzle.width} {puzzle.height}" xmlns="http://www.w3.org/2000/svg">
			{#if solutions}
				<polyline class="path" points={solutionPoints} />
			{/if}
			<path class="walls" d={wallPath} />
		</svg>
	</div>
{:else}
	<p class="empty">No se pudo generar el laberinto.</p>
{/if}

<style>
	.maze {
		container-type: inline-size;
		width: min(100%, var(--grid-max, 160mm));
		margin-inline: auto;
		background: #fff;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.walls {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.6px;
		stroke-linecap: square;
		vector-effect: non-scaling-stroke;
	}
	.path {
		fill: none;
		stroke: var(--ink-56);
		stroke-width: 2.8px;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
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
		.maze {
			background: none;
		}
		.walls {
			stroke-width: 1.4px;
		}
		.path {
			stroke-width: 2.4px;
		}
	}
</style>
