import { MODES } from './format.js';

// En un folleto se mezclan los cuatro tipos, uno por página, en este orden.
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
