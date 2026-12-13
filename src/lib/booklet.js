import { MODES } from './format.js';

// En el modo variado se mezclan los nueve tipos en este orden, repartidos
// entre las hojas según los puzles que quepan en cada una.
const ORDER = MODES;

export function isWordMode(mode) {
	return mode === 'sopa' || mode === 'crucigrama';
}

export function bookletKinds(startMode, pageCount) {
	const start = Math.max(0, ORDER.indexOf(startMode));
	const wanted = Number(pageCount);
	const count = Math.max(1, Math.round(Number.isFinite(wanted) ? wanted : 1));
	return Array.from({ length: count }, (_, index) => ORDER[(start + index) % ORDER.length]);
}

export function wordPages(kinds) {
	return kinds.filter(isWordMode).length;
}
