/**
 * Parses amounts like "12,50", "1 250.5", "1.250,50" or "1,250.50 kr".
 * When both "." and "," appear, the last one is the decimal mark. A single
 * separator used once is a decimal mark; one repeated ("1.250.000") separates
 * thousands. Returns 0 for anything else, e.g. "12abc".
 */
export function parseAmount(text: string): number {
	let cleaned = text.replace(/\s/g, "").replace(/kr$/i, "");
	const lastDot = cleaned.lastIndexOf(".");
	const lastComma = cleaned.lastIndexOf(",");
	if (lastDot >= 0 && lastComma >= 0) {
		const thousands = lastDot > lastComma ? "," : ".";
		cleaned = cleaned.split(thousands).join("");
	}
	for (const separator of [".", ","]) {
		if (cleaned.split(separator).length > 2) {
			cleaned = cleaned.split(separator).join("");
		}
	}
	cleaned = cleaned.replace(",", ".");
	if (!/^\d+(\.\d+)?$/.test(cleaned)) return 0;
	return Number(cleaned);
}

/** Formats a number as "1 250,00 kr", or "1 250 kr" with `decimals` 0. */
export function formatKr(amount: number, decimals = 2): string {
	const text = amount.toLocaleString("sv-SE", {
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
	});
	// Regular spaces instead of non-breaking ones, which the PDF font lacks.
	return `${text.replace(/[  ]/g, " ")} kr`;
}

/** Today's date as YYYY-MM-DD in local time. */
export function todayIso(): string {
	const now = new Date();
	const offset = now.getTimezoneOffset() * 60_000;
	return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Builds a filename like "Utläggsblankett_Anna_Svensson_2026-11-09.pdf". */
export function buildFilename(title: string, name: string, date: string) {
	const safeName = name.trim().replace(/[^\wåäöÅÄÖ-]+/g, "_");
	return `${title}_${safeName}_${date}.pdf`;
}
