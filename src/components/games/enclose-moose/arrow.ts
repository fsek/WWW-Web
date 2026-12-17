import { Direction } from "./grid";

/**
 * Dashed, smoothly cornered arrows along a path of tiles (the moose's escape
 * path and portal connections). All lengths are in cells.
 */

interface Point {
	x: number;
	y: number;
}

/** A flattened sub path with cumulative lengths */
interface Contour {
	points: Point[];
	lengths: number[];
	length: number;
}

const QUAD_SEGMENTS = 8;

function center(flatIndex: number, gridWidth: number): Point {
	return {
		x: (flatIndex % gridWidth) + 0.5,
		y: Math.floor(flatIndex / gridWidth) + 0.5,
	};
}

function measure(points: Point[]): Contour {
	const lengths = [0];
	for (let i = 1; i < points.length; i++) {
		lengths.push(
			lengths[i - 1] +
				Math.hypot(
					points[i].x - points[i - 1].x,
					points[i].y - points[i - 1].y,
				),
		);
	}
	return { points, lengths, length: lengths[lengths.length - 1] };
}

export function buildArrowPath(
	flatIndices: number[],
	gridWidth: number,
	extraLength = 0,
	extraDirection: Direction | null = null,
): Contour[] {
	if (flatIndices.length === 0) return [];
	const points = flatIndices.map((index) => center(index, gridWidth));

	const contours: Point[][] = [[points[0]]];
	const current = () => contours[contours.length - 1];

	for (let i = 1; i < points.length - 1; i++) {
		const rowDiff = Math.abs(
			Math.floor(flatIndices[i + 1] / gridWidth) -
				Math.floor(flatIndices[i] / gridWidth),
		);
		const columnDiff = Math.abs(
			(flatIndices[i + 1] % gridWidth) - (flatIndices[i] % gridWidth),
		);
		if (rowDiff + columnDiff !== 1) {
			// Avoid discontinuities (portals)
			contours.push([points[i + 1]]);
			i++;
			continue;
		}

		const prev = points[i - 1];
		const corner = points[i];
		const next = points[i + 1];
		const incoming = { x: corner.x - prev.x, y: corner.y - prev.y };
		const outgoing = { x: next.x - corner.x, y: next.y - corner.y };
		const incomingLength = Math.hypot(incoming.x, incoming.y);
		const outgoingLength = Math.hypot(outgoing.x, outgoing.y);
		const radius = Math.min(incomingLength, outgoingLength) / 2;

		const start = {
			x: corner.x - (incoming.x / incomingLength) * radius,
			y: corner.y - (incoming.y / incomingLength) * radius,
		};
		const end = {
			x: corner.x + (outgoing.x / outgoingLength) * radius,
			y: corner.y + (outgoing.y / outgoingLength) * radius,
		};

		current().push(start);
		for (let s = 1; s <= QUAD_SEGMENTS; s++) {
			const t = s / QUAD_SEGMENTS;
			const u = 1 - t;
			current().push({
				x: u * u * start.x + 2 * u * t * corner.x + t * t * end.x,
				y: u * u * start.y + 2 * u * t * corner.y + t * t * end.y,
			});
		}
	}

	const last = points[points.length - 1];
	current().push(last);

	// Extend the end in the escape direction, or along the path
	let angle: number | null = null;
	if (extraDirection) {
		angle = {
			[Direction.up]: -Math.PI / 2,
			[Direction.down]: Math.PI / 2,
			[Direction.left]: Math.PI,
			[Direction.right]: 0,
		}[extraDirection];
	} else {
		const contour = current();
		for (let i = contour.length - 1; i > 0; i--) {
			const dx = contour[i].x - contour[i - 1].x;
			const dy = contour[i].y - contour[i - 1].y;
			if (dx !== 0 || dy !== 0) {
				angle = Math.atan2(dy, dx);
				break;
			}
		}
	}
	if (angle !== null && extraLength !== 0) {
		current().push({
			x: last.x + extraLength * Math.cos(angle),
			y: last.y + extraLength * Math.sin(angle),
		});
	}

	return contours.filter((points) => points.length > 1).map(measure);
}

/** Point and direction (angle) at a distance along a contour */
function pointAt(contour: Contour, distance: number) {
	const { points, lengths } = contour;
	let i = 1;
	while (i < points.length - 1 && lengths[i] < distance) i++;
	const a = points[i - 1];
	const b = points[i];
	const segment = lengths[i] - lengths[i - 1];
	const t = segment === 0 ? 0 : (distance - lengths[i - 1]) / segment;
	return {
		x: a.x + (b.x - a.x) * Math.min(1, Math.max(0, t)),
		y: a.y + (b.y - a.y) * Math.min(1, Math.max(0, t)),
		angle: Math.atan2(b.y - a.y, b.x - a.x),
	};
}

function strokeRange(
	ctx: CanvasRenderingContext2D,
	contour: Contour,
	from: number,
	to: number,
	scale: number,
) {
	const start = Math.max(0, from);
	const end = Math.min(contour.length, to);
	if (end <= start) return;

	const first = pointAt(contour, start);
	ctx.beginPath();
	ctx.moveTo(first.x * scale, first.y * scale);
	for (let i = 1; i < contour.points.length; i++) {
		if (contour.lengths[i] <= start) continue;
		if (contour.lengths[i] >= end) break;
		ctx.lineTo(contour.points[i].x * scale, contour.points[i].y * scale);
	}
	const last = pointAt(contour, end);
	ctx.lineTo(last.x * scale, last.y * scale);
	ctx.stroke();
}

export interface ArrowStyle {
	color: string;
	showArrowHead: boolean;
	/** Idle steps per idle period for the marching dashes */
	frequency: number;
}

/**
 * @param progress how much of the arrow is shown, in [0, 1]
 * @param idleValue the idle loop value in [0, 1)
 * @param scale pixels per cell
 */
export function drawArrow(
	ctx: CanvasRenderingContext2D,
	contours: Contour[],
	progress: number,
	idleValue: number,
	scale: number,
	style: ArrowStyle,
) {
	if (contours.length === 0 || progress <= 0) return;

	ctx.save();
	ctx.strokeStyle = style.color;
	ctx.lineWidth = scale / 15;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";

	const dash = 3 / 5;
	const gap = 2 / 5;
	const step = Math.floor(idleValue * style.frequency);
	const startDistance =
		((step - style.frequency) * (dash + gap)) / style.frequency;

	const totalLength = contours.reduce(
		(sum, contour) => sum + contour.length,
		0,
	);
	let remaining = totalLength * progress;
	for (const contour of contours) {
		if (remaining <= 0) break;
		const visibleLength = Math.min(remaining, contour.length);
		for (
			let distance = startDistance;
			distance < visibleLength;
			distance += dash + gap
		) {
			strokeRange(
				ctx,
				contour,
				distance,
				Math.min(distance + dash, visibleLength),
				scale,
			);
		}
		remaining -= visibleLength;
	}

	if (style.showArrowHead) {
		let headDistance = totalLength * progress;
		for (const contour of contours) {
			if (headDistance <= contour.length) {
				const tip = pointAt(contour, headDistance);
				const arrowLength = 1 / 2;
				const spread = Math.PI / 6;
				ctx.beginPath();
				for (const side of [-spread, spread]) {
					ctx.moveTo(tip.x * scale, tip.y * scale);
					ctx.lineTo(
						(tip.x - arrowLength * Math.cos(tip.angle + side)) * scale,
						(tip.y - arrowLength * Math.sin(tip.angle + side)) * scale,
					);
				}
				ctx.stroke();
				break;
			}
			headDistance -= contour.length;
		}
	}

	ctx.restore();
}

/** The color matrix of a hue rotation (same as CSS hue-rotate) */
export function hueRotationMatrix(angleDeg: number): number[] {
	const angle = (angleDeg * Math.PI) / 180;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const lumR = 0.213;
	const lumG = 0.715;
	const lumB = 0.072;
	return [
		lumR + cos * (1 - lumR) + sin * -lumR,
		lumG + cos * -lumG + sin * -lumG,
		lumB + cos * -lumB + sin * (1 - lumB),
		lumR + cos * -lumR + sin * 0.143,
		lumG + cos * (1 - lumG) + sin * 0.14,
		lumB + cos * -lumB + sin * -0.283,
		lumR + cos * -lumR + sin * -(1 - lumR),
		lumG + cos * -lumG + sin * lumG,
		lumB + cos * (1 - lumB) + sin * lumB,
	];
}

export function applyColorMatrix(
	matrix: number[],
	r: number,
	g: number,
	b: number,
): [number, number, number] {
	const clamp = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
	return [
		clamp(matrix[0] * r + matrix[1] * g + matrix[2] * b),
		clamp(matrix[3] * r + matrix[4] * g + matrix[5] * b),
		clamp(matrix[6] * r + matrix[7] * g + matrix[8] * b),
	];
}
