"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import type { BoardRenderer } from "./boardRenderer";
import type { EncloseGrid, Tile } from "./grid";

const MIN_SCALE = 1;
const MAX_SCALE = 2.5;
/** Pointer movement (px) after which a press is a pan rather than a tap */
const TAP_SLOP = 8;
/** Limit the canvas resolution when zoomed in */
const MAX_CANVAS_SIZE = 4096;
/** The canvas reaches this many cells above the board, since some sprites are taller than a cell */
const TOP_PADDING_CELLS = 1;

interface Transform {
	scale: number;
	x: number;
	y: number;
}

interface BoardProps {
	grid: EncloseGrid;
	renderer: BoardRenderer;
	onTapTile: (tile: Tile) => void;
	/** Overlays drawn above the board, in board coordinates */
	overlay: (cellSize: number) => ReactNode;
}

/**
 * The level board: the grid is drawn on a canvas which can be zoomed and
 * panned (pinch, mouse wheel or drag when zoomed in). Taps toggle walls.
 */
export function Board({ grid, renderer, onTapTile, overlay }: BoardProps) {
	const viewportRef = useRef<HTMLDivElement>(null);
	const boardRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);

	const [viewport, setViewport] = useState({ width: 0, height: 0 });
	const [transform, setTransform] = useState<Transform>({
		scale: 1,
		x: 0,
		y: 0,
	});
	const transformRef = useRef(transform);
	transformRef.current = transform;

	const cellSize =
		viewport.width > 0
			? Math.min(
					viewport.width / grid.gridWidth,
					viewport.height / grid.gridHeight,
				)
			: 0;
	const boardWidth = grid.gridWidth * cellSize;
	const boardHeight = grid.gridHeight * cellSize;

	// Viewport size
	useEffect(() => {
		const element = viewportRef.current;
		if (!element) return;
		const update = () =>
			setViewport({ width: element.clientWidth, height: element.clientHeight });
		update();
		const observer = new ResizeObserver(update);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	// Canvas resolution follows the zoom so the pixel art stays sharp
	const resolution = Math.min(
		(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1) *
			transform.scale,
		boardWidth > 0 ? MAX_CANVAS_SIZE / Math.max(boardWidth, boardHeight) : 1,
	);
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		canvas.width = Math.max(1, Math.round(boardWidth * resolution));
		canvas.height = Math.max(
			1,
			Math.round((boardHeight + TOP_PADDING_CELLS * cellSize) * resolution),
		);
	}, [boardWidth, boardHeight, cellSize, resolution]);

	// Render loop
	useEffect(() => {
		const canvas = canvasRef.current;
		const ctx = canvas?.getContext("2d");
		if (!canvas || !ctx || cellSize === 0) return;
		let frame = requestAnimationFrame(function loop(now) {
			renderer.render(
				ctx,
				cellSize * resolution,
				now,
				TOP_PADDING_CELLS * cellSize * resolution,
			);
			frame = requestAnimationFrame(loop);
		});
		return () => cancelAnimationFrame(frame);
	}, [renderer, cellSize, resolution]);

	const clamp = (t: Transform): Transform => {
		const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, t.scale));
		const minX = viewport.width * (1 - scale);
		const minY = viewport.height * (1 - scale);
		return {
			scale,
			x: Math.min(0, Math.max(minX, t.x)),
			y: Math.min(0, Math.max(minY, t.y)),
		};
	};
	const clampRef = useRef(clamp);
	clampRef.current = clamp;

	/** Zoom so that the viewport point (px, py) stays in place */
	const zoomAt = (t: Transform, newScale: number, px: number, py: number) => {
		const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, newScale));
		return clampRef.current({
			scale,
			x: px - ((px - t.x) * scale) / t.scale,
			y: py - ((py - t.y) * scale) / t.scale,
		});
	};
	const zoomAtRef = useRef(zoomAt);
	zoomAtRef.current = zoomAt;

	// Mouse wheel zoom (needs a non-passive listener to prevent scrolling)
	useEffect(() => {
		const element = viewportRef.current;
		if (!element) return;
		const onWheel = (event: WheelEvent) => {
			event.preventDefault();
			const rect = element.getBoundingClientRect();
			const t = transformRef.current;
			setTransform(
				zoomAtRef.current(
					t,
					t.scale * Math.exp(-event.deltaY * 0.002),
					event.clientX - rect.left,
					event.clientY - rect.top,
				),
			);
		};
		element.addEventListener("wheel", onWheel, { passive: false });
		return () => element.removeEventListener("wheel", onWheel);
	}, []);

	// Taps, pans and pinches
	const pointers = useRef(new Map<number, { x: number; y: number }>());
	const gesture = useRef<{
		startX: number;
		startY: number;
		start: Transform;
		moved: boolean;
		pinchDistance?: number;
		pinchCenter?: { x: number; y: number };
	} | null>(null);

	const localPoint = (event: React.PointerEvent) => {
		const rect = viewportRef.current?.getBoundingClientRect();
		return {
			x: event.clientX - (rect?.left ?? 0),
			y: event.clientY - (rect?.top ?? 0),
		};
	};

	const startGesture = () => {
		const points = [...pointers.current.values()];
		if (points.length === 0) {
			gesture.current = null;
			return;
		}
		const centerX = points.reduce((sum, p) => sum + p.x, 0) / points.length;
		const centerY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
		gesture.current = {
			startX: centerX,
			startY: centerY,
			start: transformRef.current,
			moved: gesture.current?.moved ?? false,
			pinchDistance:
				points.length >= 2
					? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
					: undefined,
			pinchCenter: points.length >= 2 ? { x: centerX, y: centerY } : undefined,
		};
	};

	const onPointerDown = (event: React.PointerEvent) => {
		if (event.pointerType === "mouse" && event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		if (pointers.current.size === 0) gesture.current = null;
		pointers.current.set(event.pointerId, localPoint(event));
		startGesture();
	};

	const onPointerMove = (event: React.PointerEvent) => {
		if (!pointers.current.has(event.pointerId) || !gesture.current) return;
		pointers.current.set(event.pointerId, localPoint(event));
		const g = gesture.current;
		const points = [...pointers.current.values()];

		if (points.length >= 2 && g.pinchDistance && g.pinchCenter) {
			g.moved = true;
			const distance = Math.hypot(
				points[0].x - points[1].x,
				points[0].y - points[1].y,
			);
			const centerX = (points[0].x + points[1].x) / 2;
			const centerY = (points[0].y + points[1].y) / 2;
			const zoomed = zoomAtRef.current(
				g.start,
				(g.start.scale * distance) / g.pinchDistance,
				g.pinchCenter.x,
				g.pinchCenter.y,
			);
			setTransform(
				clampRef.current({
					...zoomed,
					x: zoomed.x + centerX - g.pinchCenter.x,
					y: zoomed.y + centerY - g.pinchCenter.y,
				}),
			);
			return;
		}

		const dx = points[0].x - g.startX;
		const dy = points[0].y - g.startY;
		if (!g.moved && Math.hypot(dx, dy) > TAP_SLOP) g.moved = true;
		if (g.moved) {
			setTransform(
				clampRef.current({ ...g.start, x: g.start.x + dx, y: g.start.y + dy }),
			);
		}
	};

	const onPointerUp = (event: React.PointerEvent) => {
		if (!pointers.current.has(event.pointerId)) return;
		const wasTap =
			pointers.current.size === 1 && gesture.current && !gesture.current.moved;
		pointers.current.delete(event.pointerId);

		if (wasTap && event.type === "pointerup") {
			const rect = boardRef.current?.getBoundingClientRect();
			if (rect && rect.width > 0) {
				const column = Math.floor(
					((event.clientX - rect.left) / rect.width) * grid.gridWidth,
				);
				const row = Math.floor(
					((event.clientY - rect.top) / rect.height) * grid.gridHeight,
				);
				if (
					column >= 0 &&
					column < grid.gridWidth &&
					row >= 0 &&
					row < grid.gridHeight
				) {
					onTapTile(grid.flatGrid[row * grid.gridWidth + column]);
				}
			}
		}
		// Continue the gesture with the remaining pointers
		if (pointers.current.size > 0) startGesture();
	};

	return (
		<div
			ref={viewportRef}
			className="relative size-full touch-none select-none"
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerUp}
		>
			<div
				className="absolute inset-0 flex items-center justify-center"
				style={{
					transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
					transformOrigin: "0 0",
				}}
			>
				<div
					ref={boardRef}
					className="relative shrink-0"
					style={{ width: boardWidth, height: boardHeight }}
				>
					<canvas
						ref={canvasRef}
						className="pixelated absolute left-0"
						style={{
							top: -TOP_PADDING_CELLS * cellSize,
							width: boardWidth,
							height: boardHeight + TOP_PADDING_CELLS * cellSize,
						}}
					/>
					{cellSize > 0 && overlay(cellSize)}
				</div>
			</div>
		</div>
	);
}
