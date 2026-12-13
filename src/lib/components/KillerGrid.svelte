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
				boxRight: column === 2 || column === 5,
				boxBottom: row === 2 || row === 5
			};
		});
	});

	// Cada caja dibuja su propio borde discontinuo dentro de sus celdas, un poco
	// separado de la línea que comparte con la caja vecina. Al haber una caja a
	// cada lado del límite, se ven dos trazos paralelos: el doble borde de la
	// referencia. Las medidas van en milímetros para imprimirse siempre igual.
	const CAGE_GAP = 0.4;
	const CAGE_STROKE = 0.25;
	const CAGE_DASH = [1.1, 0.7];

	const cageLines = $derived.by(() => {
		if (!puzzle) return { segments: [], stroke: 0.05, dash: '0.1 0.07' };
		const { size, cageOf } = puzzle;
		const perMm = size / Math.max(1, gridMax);
		const gap = CAGE_GAP * perMm;
		const cageAt = (row, column) =>
			row < 0 || column < 0 || row >= size || column >= size
				? -1
				: cageOf[row * size + column];

		const segments = [];

		// Límites verticales: una línea en la celda de la izquierda y otra en la
		// de la derecha, cada una recortada en las esquinas donde la caja gira.
		for (let row = 0; row < size; row++) {
			for (let column = 0; column < size - 1; column++) {
				const leftCage = cageAt(row, column);
				const rightCage = cageAt(row, column + 1);
				if (leftCage === rightCage) continue;
				const leftStart = row + (cageAt(row - 1, column) !== leftCage ? gap : 0);
				const leftEnd = row + 1 - (cageAt(row + 1, column) !== leftCage ? gap : 0);
				segments.push({ axis: 'v', position: column + 1 - gap, start: leftStart, end: leftEnd });
				const rightStart = row + (cageAt(row - 1, column + 1) !== rightCage ? gap : 0);
				const rightEnd = row + 1 - (cageAt(row + 1, column + 1) !== rightCage ? gap : 0);
				segments.push({ axis: 'v', position: column + 1 + gap, start: rightStart, end: rightEnd });
			}
		}

		// Límites horizontales, con el mismo criterio.
		for (let row = 0; row < size - 1; row++) {
			for (let column = 0; column < size; column++) {
				const topCage = cageAt(row, column);
				const bottomCage = cageAt(row + 1, column);
				if (topCage === bottomCage) continue;
				const topStart = column + (cageAt(row, column - 1) !== topCage ? gap : 0);
				const topEnd = column + 1 - (cageAt(row, column + 1) !== topCage ? gap : 0);
				segments.push({ axis: 'h', position: row + 1 - gap, start: topStart, end: topEnd });
				const bottomStart = column + (cageAt(row + 1, column - 1) !== bottomCage ? gap : 0);
				const bottomEnd = column + 1 - (cageAt(row + 1, column + 1) !== bottomCage ? gap : 0);
				segments.push({ axis: 'h', position: row + 1 + gap, start: bottomStart, end: bottomEnd });
			}
		}

		// Une los tramos alineados para que el trazo discontinuo no se corte en
		// cada celda.
		const groups = new Map();
		for (const { axis, position, start, end } of segments) {
			if (end <= start) continue;
			const key = `${axis}${position.toFixed(5)}`;
			const group = groups.get(key);
			if (group) group.intervals.push([start, end]);
			else groups.set(key, { axis, position, intervals: [[start, end]] });
		}

		const merged = [];
		for (const { axis, position, intervals } of groups.values()) {
			intervals.sort((a, b) => a[0] - b[0]);
			let [start, end] = intervals[0];
			for (let index = 1; index < intervals.length; index++) {
				const [nextStart, nextEnd] = intervals[index];
				if (nextStart <= end + 0.00001) {
					end = Math.max(end, nextEnd);
				} else {
					merged.push({ axis, position, start, end });
					[start, end] = [nextStart, nextEnd];
				}
			}
			merged.push({ axis, position, start, end });
		}

		return {
			segments: merged,
			stroke: CAGE_STROKE * perMm,
			dash: `${CAGE_DASH[0] * perMm} ${CAGE_DASH[1] * perMm}`
		};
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
				class:box-right={cell.boxRight}
				class:box-bottom={cell.boxBottom}
			>
				{#if cell.sum !== null}<span class="sum">{cell.sum}</span>{/if}
				{#if cell.value}<span class="num">{cell.value}</span>{/if}
			</span>
		{/each}
		<svg
			class="cages"
			viewBox="0 0 {puzzle.size} {puzzle.size}"
			preserveAspectRatio="none"
			aria-hidden="true"
		>
			{#each cageLines.segments as segment}
				<line
					x1={segment.axis === 'h' ? segment.start : segment.position}
					y1={segment.axis === 'h' ? segment.position : segment.start}
					x2={segment.axis === 'h' ? segment.end : segment.position}
					y2={segment.axis === 'h' ? segment.position : segment.end}
					stroke-width={cageLines.stroke}
					stroke-dasharray={cageLines.dash}
				/>
			{/each}
		</svg>
	</div>
{:else}
	<p class="empty">No se pudo generar el killer sudoku.</p>
{/if}

<style>
	.killer {
		position: relative;
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
		width: min(100%, var(--grid-max, 160mm));
		margin-inline: auto;
		background: #fff;
		border: 2px solid var(--ink);
	}
	.cages {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.cages line {
		stroke: var(--ink);
		stroke-linecap: butt;
	}
	.cell {
		position: relative;
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		/* La cuadrícula original del sudoku, tenue, para no competir con las cajas. */
		border-right: 1px solid rgb(0 0 0 / 20%);
		border-bottom: 1px solid rgb(0 0 0 / 20%);
		font-variant-numeric: tabular-nums;
	}
	.cell:nth-child(9n) {
		border-right: 0;
	}
	.cell:nth-child(n + 73) {
		border-bottom: 0;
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
	}
</style>
