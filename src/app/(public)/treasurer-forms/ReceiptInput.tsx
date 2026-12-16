"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { PdfImage, PdfTextItem } from "./pdf";

/** Longest side of a receipt image, in pixels. */
const MAX_SIDE = 1800;
/** PDF receipts with more pages than this are cut off. */
const MAX_PDF_PAGES = 10;

/** Draws onto a white canvas (for transparent images) and encodes as JPEG. */
function toJpeg(
	width: number,
	height: number,
	draw: (
		canvas: HTMLCanvasElement,
		context: CanvasRenderingContext2D,
	) => unknown,
): Promise<PdfImage> {
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(width);
	canvas.height = Math.round(height);
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Canvas not supported");
	context.fillStyle = "#ffffff";
	context.fillRect(0, 0, canvas.width, canvas.height);
	return Promise.resolve(draw(canvas, context)).then(() => ({
		dataUrl: canvas.toDataURL("image/jpeg", 0.85),
		width: canvas.width,
		height: canvas.height,
		format: "JPEG" as const,
	}));
}

/** Reads an image file and scales it down to at most MAX_SIDE. */
async function loadImage(file: File): Promise<PdfImage[]> {
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
	const image = await toJpeg(
		bitmap.width * scale,
		bitmap.height * scale,
		(canvas, context) =>
			context.drawImage(bitmap, 0, 0, canvas.width, canvas.height),
	);
	bitmap.close();
	return [image];
}

/** Renders every page of a PDF to an image. */
async function loadPdf(file: File): Promise<PdfImage[]> {
	// Loaded on demand: pdf.js is large and only works in the browser.
	const { pdfjs } = await import("react-pdf");
	pdfjs.GlobalWorkerOptions.workerSrc = new URL(
		"pdfjs-dist/build/pdf.worker.min.mjs",
		import.meta.url,
	).toString();

	const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() })
		.promise;
	try {
		const pages: PdfImage[] = [];
		for (let n = 1; n <= Math.min(pdf.numPages, MAX_PDF_PAGES); n++) {
			const page = await pdf.getPage(n);
			const size = page.getViewport({ scale: 1 });
			const viewport = page.getViewport({
				scale: MAX_SIDE / Math.max(size.width, size.height),
			});
			const image = await toJpeg(
				viewport.width,
				viewport.height,
				(canvas, context) =>
					page.render({ canvas, canvasContext: context, viewport }).promise,
			);

			// Keep the page's text, so it can still be copied from the result.
			const content = await page.getTextContent();
			const text: PdfTextItem[] = [];
			for (const item of content.items) {
				if (!("str" in item) || !item.str.trim()) continue;
				const [, , c, d, e, f] = item.transform;
				const [left, baseline] = size.convertToViewportPoint(e, f);
				text.push({
					text: item.str,
					x: left / size.width,
					y: baseline / size.height,
					width: item.width / size.width,
					fontSize: Math.hypot(c, d) / size.height,
				});
			}
			pages.push({ ...image, text });
		}
		return pages;
	} finally {
		await pdf.destroy();
	}
}

function loadReceipt(file: File): Promise<PdfImage[]> {
	return file.type === "application/pdf" ? loadPdf(file) : loadImage(file);
}

type Props = {
	/** One image per page; a photo is a single page. */
	value: PdfImage[] | null;
	onChange: (pages: PdfImage[] | null) => void;
};

export default function ReceiptInput({ value, onChange }: Props) {
	const { t } = useTranslation("treasurer-forms");
	const id = useId();

	async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		onChange(null);
		if (!file) return;
		try {
			onChange(await loadReceipt(file));
		} catch {
			toast.error(t("errors.receipt_unreadable"));
		}
	}

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id}>{t("receipt_image")}</Label>
			<Input
				id={id}
				type="file"
				accept="image/*,application/pdf"
				onChange={handleChange}
			/>
			{value?.map((page, index) => (
				<img
					// biome-ignore lint/suspicious/noArrayIndexKey: pages never reorder
					key={index}
					src={page.dataUrl}
					alt={t("receipt_preview")}
					className="max-h-96 w-fit rounded-md border object-contain"
				/>
			))}
		</div>
	);
}
