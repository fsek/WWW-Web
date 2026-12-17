"use client";

import {
	type CSSProperties,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useIdleStep } from "../common/IdleClock";
import { Wiggle } from "../common/Wiggle";

interface CloudOptions {
	minPuffs?: number;
	puffVariance?: number;
	minAngular?: number;
	angularVariance?: number;
	minRadial?: number;
	radialVariance?: number;
	bulgeFactor?: number;
}

/** A random cloud shaped SVG path around an ellipse filling width x height */
export function cloudPath(
	width: number,
	height: number,
	{
		minPuffs = 7,
		puffVariance = 5,
		minAngular = 0.15,
		angularVariance = 0.2,
		minRadial = 0,
		radialVariance = 0.15,
		bulgeFactor = 0.3,
	}: CloudOptions = {},
) {
	const cx = width / 2;
	const cy = height / 2;
	const a = width / 2;
	const b = height / 2;
	const numPuffs = minPuffs + Math.floor(Math.random() * puffVariance);

	// Lookup table of ellipse arc lengths by angle
	const resolution = 360;
	const stepAngle = (2 * Math.PI) / resolution;
	const arcLengths = [0];
	let accumulated = 0;
	let prev = { x: cx + a, y: cy };
	for (let i = 0; i < resolution; i++) {
		const angle = i * stepAngle;
		const current = {
			x: cx + a * Math.cos(angle),
			y: cy + b * Math.sin(angle),
		};
		accumulated += Math.hypot(current.x - prev.x, current.y - prev.y);
		arcLengths.push(accumulated);
		prev = current;
	}

	// Jittered points along the ellipse, evenly spaced by arc length
	const distanceStep = accumulated / numPuffs;
	const points: { x: number; y: number }[] = [];
	for (let i = 0; i < numPuffs; i++) {
		const angularJitter = minAngular + Math.random() * angularVariance;
		const target = (i + angularJitter) * distanceStep;
		const index = Math.max(
			0,
			arcLengths.findIndex((length) => length > target) - 1,
		);
		const t =
			(target - arcLengths[index]) /
			((arcLengths[index + 1] ?? arcLengths[index] + 1) - arcLengths[index] ||
				1);
		const angle = (index + t) * stepAngle;
		const radialJitter = minRadial + Math.random() * radialVariance;
		points.push({
			x: cx + a * (1 + radialJitter) * Math.cos(angle),
			y: cy + b * (1 + radialJitter) * Math.sin(angle),
		});
	}

	// Cubic Bézier puffs between the points, bulging outwards
	let d = `M ${points[0].x} ${points[0].y}`;
	for (let i = 0; i < numPuffs; i++) {
		const p1 = points[i];
		const p2 = points[(i + 1) % numPuffs];
		const dx = p2.x - p1.x;
		const dy = p2.y - p1.y;
		const length = Math.hypot(dx, dy) || 1;
		const normalX = dy / length;
		const normalY = -dx / length;
		const bulge = length * bulgeFactor;
		const c1x = p1.x + dx * 0.25 + normalX * bulge;
		const c1y = p1.y + dy * 0.25 + normalY * bulge;
		const c2x = p1.x + dx * 0.75 + normalX * bulge;
		const c2y = p1.y + dy * 0.75 + normalY * bulge;
		d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`;
	}
	return `${d} Z`;
}

function Cloud({ text, color }: { text: string; color: string }) {
	const step = useIdleStep(2);
	const textRef = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState({ width: 0, height: 0 });

	useLayoutEffect(() => {
		const element = textRef.current;
		if (!element) return;
		const update = () =>
			setSize({ width: element.offsetWidth, height: element.offsetHeight });
		update();
		const observer = new ResizeObserver(update);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	// The cloud is regenerated every wiggle
	// biome-ignore lint/correctness/useExhaustiveDependencies: new shape every step
	const path = useMemo(
		() => (size.width > 0 ? cloudPath(size.width, size.height) : ""),
		[size.width, size.height, step],
	);

	return (
		<div className="relative">
			<svg
				className="pointer-events-none absolute inset-0 overflow-visible"
				width={size.width}
				height={size.height}
				aria-hidden="true"
			>
				<path d={path} fill={color} />
			</svg>
			<div
				ref={textRef}
				className="font-schoolbell relative px-5 py-2.5 text-center text-sm text-black"
				style={{ whiteSpace: "pre-line" }}
			>
				{text}
			</div>
		</div>
	);
}

/** easeOutBack */
const EASING = "cubic-bezier(0.175, 0.885, 0.32, 1.275)";

/**
 * A thought bubble with two small dots, which pop in one after the other.
 * The bubble is laid out so that its bottom is where the dots end.
 */
export function ThoughtBubble({
	text,
	isVisible = true,
	color = "rgba(255, 255, 255, 0.86)",
	className,
	style,
}: {
	text: string;
	isVisible?: boolean;
	color?: string;
	className?: string;
	style?: CSSProperties;
}) {
	// Intervals of the 500 ms animation: dot 1 [0, 0.3], dot 2 [0.3, 0.6], cloud [0.6, 1]
	const part = (start: number, end: number): CSSProperties => {
		const duration = (end - start) * 500;
		const delay = (isVisible ? start : 1 - end) * 500;
		return {
			transform: `scale(${isVisible ? 1 : 0})`,
			opacity: isVisible ? 1 : 0,
			transition: `transform ${duration}ms ${EASING} ${delay}ms, opacity ${duration}ms ${EASING} ${delay}ms`,
		};
	};

	return (
		<div
			className={className}
			style={{
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				pointerEvents: "none",
				...style,
			}}
		>
			<div style={part(0.6, 1)}>
				<Wiggle inline={false}>
					<Cloud text={text} color={color} />
				</Wiggle>
			</div>
			<div style={{ transform: "translate(-5px, 30px)" }}>
				<div style={part(0, 0.3)}>
					<Wiggle inline={false}>
						<div
							className="size-1.5 rounded-full"
							style={{ backgroundColor: color }}
						/>
					</Wiggle>
				</div>
			</div>
			<div style={{ transform: "translate(-13px, 10px)" }}>
				<div style={part(0.3, 0.6)}>
					<Wiggle inline={false}>
						<div
							className="size-2.5 rounded-full"
							style={{ backgroundColor: color }}
						/>
					</Wiggle>
				</div>
			</div>
		</div>
	);
}
