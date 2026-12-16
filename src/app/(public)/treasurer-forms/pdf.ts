import { jsPDF } from "jspdf";
import { formatKr, todayIso } from "./format";

/*
 * PDF generation for the treasurer forms. All measurements are in mm (A4 is
 * 210 x 297). The generated documents are always in Swedish, since they are
 * submitted to the treasurer.
 */

/**
 * A piece of text on an image, with every measure a fraction of the image's
 * width or height. Used to keep the text of PDF receipts selectable.
 */
export type PdfTextItem = {
	text: string;
	/** Left edge. */
	x: number;
	/** Baseline, from the top. */
	y: number;
	width: number;
	fontSize: number;
};

export type PdfImage = {
	dataUrl: string;
	width: number;
	height: number;
	format: "PNG" | "JPEG";
	text?: PdfTextItem[];
};

export type PdfField =
	| { kind: "text" | "area" | "money"; label: string; value: string }
	| { kind: "sign"; label: string; image: PdfImage };

export type PdfGroup = { heading: string; fields: PdfField[] };

export type Trip = { date: string; purpose: string; mil: number };

type Header = { title: string; subtitle?: string };
type Rgb = [number, number, number];

const COLORS: Record<string, Rgb> = {
	accent: [247, 139, 72], // --forange, the site's primary orange
	ink: [31, 27, 24],
	muted: [110, 102, 95],
	line: [204, 197, 188],
	soft: [248, 245, 241],
	white: [255, 255, 255],
};

const PAGE_LEFT = 15;
const PAGE_RIGHT = 195;
const PAGE_WIDTH = PAGE_RIGHT - PAGE_LEFT;
const PAGE_HEIGHT = 297;
const FIELD_GAP = 2;
const SECTION_GAP = 4;

const FIELD_HEIGHT: Partial<Record<PdfField["kind"], number>> = {
	area: 24,
	sign: 18,
};
const DEFAULT_FIELD_HEIGHT = 12;
/**
 * Longer texts (e.g. the comment) may grow to at most this many lines. With
 * both text areas full, the expense form must still end well above the
 * bottom of the page (at about 277 mm with 6 lines).
 */
export const MAX_AREA_LINES = 6;
/** Width of the field column in the card and expense forms. */
const RECEIPT_COLUMN_WIDTH = 104;

const TRIP_COLUMN_WIDTHS = [25, 75, 25, 25, 30];
const TRIP_FONT_SIZE = 9;
const TRIP_COLUMN_TITLES = [
	"Datum",
	"Resemål – vad var syftet med resan?",
	"Antal mil",
	"kr/mil",
	"Summa bilersättning",
];

/* Drawing primitives */

/** Title, subtitle and date at the top. Returns the y where content starts. */
function drawHeader(doc: jsPDF, { title, subtitle }: Header): number {
	doc.setFillColor(...COLORS.accent);
	doc.rect(0, 0, 210, 5, "F");

	doc.setFont("helvetica", "bold");
	doc.setFontSize(22);
	doc.setTextColor(...COLORS.ink);
	doc.text(title, PAGE_LEFT, 22);

	doc.setFont("helvetica", "normal");
	doc.setFontSize(10);
	doc.setTextColor(...COLORS.muted);
	if (subtitle) doc.text(subtitle, PAGE_LEFT, 29);

	doc.setFontSize(8.5);
	doc.text(`Skapad ${todayIso()}`, PAGE_RIGHT, 22, { align: "right" });

	doc.setDrawColor(...COLORS.accent);
	doc.setLineWidth(0.6);
	doc.line(PAGE_LEFT, 34, PAGE_RIGHT, 34);

	return 42;
}

/** Section heading with a thin rule below. Returns the next y. */
function drawSectionHeading(
	doc: jsPDF,
	text: string,
	y: number,
	width: number,
): number {
	doc.setFont("helvetica", "bold");
	doc.setFontSize(10.5);
	doc.setTextColor(...COLORS.accent);
	doc.text(text, PAGE_LEFT, y + 4);

	doc.setDrawColor(...COLORS.line);
	doc.setLineWidth(0.25);
	doc.line(PAGE_LEFT, y + 6, PAGE_LEFT + width, y + 6);
	return y + 9;
}

/** Rounded box with a small label at the top and the value below. */
function drawField(
	doc: jsPDF,
	x: number,
	y: number,
	w: number,
	h: number,
	label: string,
	value?: string,
	{ maxLines = 1, bold = false } = {},
) {
	doc.setFillColor(...COLORS.soft);
	doc.setDrawColor(...COLORS.line);
	doc.setLineWidth(0.25);
	doc.roundedRect(x, y, w, h, 1.2, 1.2, "FD");

	doc.setFont("helvetica", "normal");
	doc.setFontSize(6.5);
	doc.setTextColor(...COLORS.muted);
	doc.text(label, x + 2, y + 3.8);

	if (value) {
		doc.setFont("helvetica", bold ? "bold" : "normal");
		doc.setFontSize(10.5);
		doc.setTextColor(...COLORS.ink);
		const lines = doc.splitTextToSize(value, w - 4).slice(0, maxLines);
		doc.text(lines, x + 2, y + 8.6);
	}
}

/** Places an image as large as possible inside the box without distortion. */
function drawImageFitted(
	doc: jsPDF,
	image: PdfImage,
	x: number,
	y: number,
	w: number,
	h: number,
) {
	const scale = Math.min(w / image.width, h / image.height);
	const drawnWidth = image.width * scale;
	const drawnHeight = image.height * scale;
	doc.addImage(
		image.dataUrl,
		image.format,
		x + (w - drawnWidth) / 2,
		y + (h - drawnHeight) / 2,
		drawnWidth,
		drawnHeight,
	);
	if (image.text) {
		drawInvisibleText(
			doc,
			image.text,
			x + (w - drawnWidth) / 2,
			y + (h - drawnHeight) / 2,
			drawnWidth,
			drawnHeight,
		);
	}
}

const PT_PER_MM = 72 / 25.4;

/**
 * Lays invisible text over an image so it can be selected and copied.
 */
function drawInvisibleText(
	doc: jsPDF,
	items: PdfTextItem[],
	x: number,
	y: number,
	w: number,
	h: number,
) {
	doc.setFont("helvetica", "normal");
	for (const item of items) {
		const fontSize = item.fontSize * h * PT_PER_MM;
		if (fontSize <= 0) continue;
		doc.setFontSize(fontSize);
		// Stretch the text to cover the same width as in the original.
		const naturalWidth = doc.getTextWidth(item.text);
		doc.text(item.text, x + item.x * w, y + item.y * h, {
			renderingMode: "invisible",
			horizontalScale:
				naturalWidth > 0 ? (item.width * w) / naturalWidth : undefined,
		});
	}
}

/** Height of a field box. Text areas grow with their content. */
function fieldHeight(doc: jsPDF, field: PdfField, width: number): number {
	const base = FIELD_HEIGHT[field.kind] ?? DEFAULT_FIELD_HEIGHT;
	if (field.kind !== "area" || !field.value) return base;

	doc.setFont("helvetica", "normal");
	doc.setFontSize(10.5);
	const lines = Math.min(
		doc.splitTextToSize(field.value, width - 4).length,
		MAX_AREA_LINES,
	);
	return Math.max(base, 8.6 + (lines - 1) * 4.3 + 2.5);
}

/* Section card and expense forms */

let measuringDoc: jsPDF | null = null;

/** How many lines `text` wraps to in a box of the given width. */
function lineCount(text: string, fontSize: number, width: number): number {
	if (!text.trim()) return 0;
	measuringDoc ??= new jsPDF({ unit: "mm", format: "a4" });
	measuringDoc.setFont("helvetica", "normal");
	measuringDoc.setFontSize(fontSize);
	return measuringDoc.splitTextToSize(text.trim(), width).length;
}

/**
 * How many lines a text area takes up in the card and expense PDFs, so the
 * form can warn before anything past MAX_AREA_LINES gets cut off.
 */
export function receiptAreaLineCount(text: string): number {
	return lineCount(text, 10.5, RECEIPT_COLUMN_WIDTH - 4);
}

/**
 * Whether a trip purpose fits on its single line in the mileage PDF, so the
 * form can warn before the rest gets cut off.
 */
export function tripPurposeFits(text: string): boolean {
	return lineCount(text, TRIP_FONT_SIZE, TRIP_COLUMN_WIDTHS[1] - 3) <= 1;
}

/**
 * Fields in a column on the left, the receipt's first page in a tall box on
 * the right, and each receipt page in full on its own appendix page.
 */
export function buildReceiptPdf(
	header: Header & { name: string },
	groups: PdfGroup[],
	receipt: PdfImage[],
): jsPDF {
	const doc = new jsPDF({ unit: "mm", format: "a4" });
	let y = drawHeader(doc, header);

	const columnWidth = RECEIPT_COLUMN_WIDTH;
	const receiptX = 124;
	const receiptWidth = PAGE_RIGHT - receiptX;
	let receiptTop = 0;

	groups.forEach((group, index) => {
		y = drawSectionHeading(doc, group.heading, y, columnWidth);
		if (index === 0) receiptTop = y;

		for (const field of group.fields) {
			// Empty text areas (e.g. a blank comment) are skipped.
			if (field.kind === "area" && !field.value) continue;

			const height = fieldHeight(doc, field, columnWidth);
			drawField(
				doc,
				PAGE_LEFT,
				y,
				columnWidth,
				height,
				field.label,
				field.kind === "sign" ? undefined : field.value,
				{
					// Only text areas grow; other boxes have room for one line.
					maxLines: field.kind === "area" ? MAX_AREA_LINES : 1,
					bold: field.kind === "money",
				},
			);
			if (field.kind === "sign") {
				drawImageFitted(
					doc,
					field.image,
					PAGE_LEFT + 2,
					y + 4.5,
					columnWidth - 4,
					height - 5.5,
				);
			}
			y += height + FIELD_GAP;
		}
		y += SECTION_GAP;
	});

	const receiptHeight = y - FIELD_GAP - SECTION_GAP - receiptTop;
	doc.setDrawColor(...COLORS.line);
	doc.setLineWidth(0.25);
	doc.roundedRect(
		receiptX,
		receiptTop,
		receiptWidth,
		receiptHeight,
		1.2,
		1.2,
		"S",
	);
	doc.setFont("helvetica", "normal");
	doc.setFontSize(6.5);
	doc.setTextColor(...COLORS.muted);
	doc.text("Kvitto", receiptX + 2, receiptTop + 3.8);
	drawImageFitted(
		doc,
		receipt[0],
		receiptX + 2,
		receiptTop + 6,
		receiptWidth - 4,
		receiptHeight - 8,
	);

	receipt.forEach((page, index) => {
		doc.addPage();
		const pageCount =
			receipt.length > 1 ? ` (${index + 1}/${receipt.length})` : "";
		const pageY = drawHeader(doc, {
			title: `Bilaga: kvitto${pageCount}`,
			subtitle: `${header.title} – ${header.name}`,
		});
		drawImageFitted(
			doc,
			page,
			PAGE_LEFT,
			pageY,
			PAGE_WIDTH,
			PAGE_HEIGHT - pageY - 15,
		);
	});

	return doc;
}

/* Mileage */

export function buildMileagePdf(
	header: Header,
	payee: { label: string; value: string }[],
	trips: Trip[],
	rate: number,
): jsPDF {
	const doc = new jsPDF({ unit: "mm", format: "a4" });
	let y = drawHeader(doc, header);

	// Payee details in two columns: name/bank, clearing/account.
	y = drawSectionHeading(doc, "Betala ut till följande person", y, PAGE_WIDTH);
	const halfWidth = (PAGE_WIDTH - FIELD_GAP) / 2;
	payee.forEach((field, index) => {
		const column = index % 2;
		const x = PAGE_LEFT + column * (halfWidth + FIELD_GAP);
		drawField(
			doc,
			x,
			y,
			halfWidth,
			DEFAULT_FIELD_HEIGHT,
			field.label,
			field.value,
		);
		if (column === 1) y += DEFAULT_FIELD_HEIGHT + FIELD_GAP;
	});
	y += SECTION_GAP + 2;

	y = drawSectionHeading(doc, "Resor", y, PAGE_WIDTH);

	// Column edges, e.g. 15, 40, 115, 140, 165, 195
	const edges = [PAGE_LEFT];
	for (const width of TRIP_COLUMN_WIDTHS) {
		edges.push(edges[edges.length - 1] + width);
	}
	const isNumberColumn = (column: number) => column >= 2;

	/** Writes text in a cell, right-aligned in the number columns. */
	function writeCell(text: string, column: number, rowY: number, h: number) {
		const baseline = rowY + h / 2 + 1.2;
		if (isNumberColumn(column)) {
			doc.text(text, edges[column + 1] - 1.5, baseline, { align: "right" });
		} else {
			doc.text(text, edges[column] + 1.5, baseline);
		}
	}

	// Table header
	doc.setFillColor(...COLORS.accent);
	doc.rect(PAGE_LEFT, y, PAGE_WIDTH, 10, "F");
	doc.setFont("helvetica", "bold");
	doc.setFontSize(7.5);
	doc.setTextColor(...COLORS.ink);
	TRIP_COLUMN_TITLES.forEach((title, column) => {
		const lines = doc.splitTextToSize(title, TRIP_COLUMN_WIDTHS[column] - 3);
		const right = isNumberColumn(column);
		const x = right ? edges[column + 1] - 1.5 : edges[column] + 1.5;
		doc.text(
			lines,
			x,
			y + (lines.length > 1 ? 4 : 6),
			right ? { align: "right" } : {},
		);
	});
	y += 10;

	// One row per trip, every other row shaded.
	let total = 0;
	doc.setDrawColor(...COLORS.line);
	doc.setLineWidth(0.25);
	trips.forEach((trip, index) => {
		const sum = trip.mil * rate;
		total += sum;

		doc.setFillColor(...(index % 2 === 0 ? COLORS.soft : COLORS.white));
		doc.rect(PAGE_LEFT, y, PAGE_WIDTH, 8, "FD");

		doc.setFont("helvetica", "normal");
		doc.setFontSize(TRIP_FONT_SIZE);
		doc.setTextColor(...COLORS.ink);
		const cells = [
			trip.date,
			doc.splitTextToSize(trip.purpose, TRIP_COLUMN_WIDTHS[1] - 3)[0],
			String(trip.mil).replace(".", ","),
			formatKr(rate),
			formatKr(sum),
		];
		cells.forEach((text, column) => writeCell(text, column, y, 8));
		y += 8;
	});

	// Total
	doc.setFillColor(...COLORS.soft);
	doc.rect(edges[3], y, edges[5] - edges[3], 10, "FD");
	doc.setFont("helvetica", "bold");
	doc.setFontSize(10);
	doc.text("Summa:", edges[3] + 1.5, y + 6.5);
	doc.text(formatKr(total), edges[5] - 1.5, y + 6.5, { align: "right" });

	return doc;
}
