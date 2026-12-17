"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { PdfImage } from "./pdf";

type Props = {
	/** Called with the drawn signature after each stroke, or null when cleared. */
	onChange: (image: PdfImage | null) => void;
};

export default function SignaturePad({ onChange }: Props) {
	const { t } = useTranslation("treasurer-forms");
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const drawing = useRef(false);

	useEffect(() => {
		const context = canvasRef.current?.getContext("2d");
		if (!context) return;
		context.lineWidth = 3;
		context.lineCap = "round";
		context.lineJoin = "round";
		context.strokeStyle = "#000000";
	}, []);

	/** Converts the pointer position to the canvas's own coordinates. */
	function positionOf(event: React.PointerEvent<HTMLCanvasElement>) {
		const canvas = event.currentTarget;
		const rect = canvas.getBoundingClientRect();
		return {
			x: ((event.clientX - rect.left) * canvas.width) / rect.width,
			y: ((event.clientY - rect.top) * canvas.height) / rect.height,
		};
	}

	function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
		const context = event.currentTarget.getContext("2d");
		if (!context) return;
		drawing.current = true;
		event.currentTarget.setPointerCapture(event.pointerId);
		const { x, y } = positionOf(event);
		context.beginPath();
		context.moveTo(x, y);
		context.lineTo(x + 0.1, y); // a dot for a single tap
		context.stroke();
	}

	function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
		if (!drawing.current) return;
		const context = event.currentTarget.getContext("2d");
		const { x, y } = positionOf(event);
		context?.lineTo(x, y);
		context?.stroke();
	}

	function handlePointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
		if (!drawing.current) return;
		drawing.current = false;
		const canvas = event.currentTarget;
		onChange({
			dataUrl: canvas.toDataURL("image/png"),
			width: canvas.width,
			height: canvas.height,
			format: "PNG",
		});
	}

	function clear() {
		const canvas = canvasRef.current;
		canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
		onChange(null);
	}

	return (
		<div className="flex flex-col items-start gap-1">
			<canvas
				ref={canvasRef}
				width={600}
				height={180}
				aria-label={t("signature_aria")}
				className="w-full max-w-[600px] aspect-[10/3] rounded-md border bg-white touch-none cursor-crosshair"
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={handlePointerUp}
			/>
			<Button type="button" variant="link" className="px-0" onClick={clear}>
				{t("clear_signature")}
			</Button>
		</div>
	);
}
