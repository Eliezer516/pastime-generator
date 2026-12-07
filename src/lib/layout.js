export const PER_SHEET_OPTIONS = [1, 2, 4];

export function pageLayout(perSheet) {
	const count = PER_SHEET_OPTIONS.includes(perSheet) ? perSheet : 1;
	if (count === 2) return { count, cols: 1, rows: 2 };
	if (count === 4) return { count, cols: 2, rows: 2 };
	return { count: 1, cols: 1, rows: 1 };
}
