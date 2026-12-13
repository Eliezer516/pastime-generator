<script>
	let { printable, onPrint } = $props();
</script>

<header class="app-header">
	<div>
		<h1>Sopas de letras, crucigramas, sudokus, killer sudokus, kakuros, calcudokus, shikakus, laberintos y crucigramas matemáticos</h1>
		<p class="tagline">Puzles listos para imprimir</p>
	</div>
	<button class="btn primary" onclick={onPrint} disabled={!printable}>Imprimir</button>
</header>

<style>
	.app-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		max-width: 1240px;
		margin: 0 auto;
		padding: 20px 40px;
		border-bottom: 1px solid var(--line);
	}
	h1 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.tagline {
		margin: 2px 0 0;
		font-size: 13px;
		color: var(--ink-56);
	}
	@media (max-width: 980px) {
		.app-header {
			padding: 16px 20px;
		}
	}
	@media (max-width: 520px) {
		h1 {
			font-size: 16px;
		}
		.tagline {
			display: none;
		}
	}
	@media print {
		.app-header {
			display: none;
		}
	}
</style>
