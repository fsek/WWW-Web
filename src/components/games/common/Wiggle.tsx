"use client";

import { type CSSProperties, type PropsWithChildren, useMemo } from "react";
import { useIdleStep } from "./IdleClock";
import { OutlinedText } from "./OutlinedText";

interface WiggleProps {
	/** How many times per idle period (1 s) the wiggle changes */
	frequency?: number;
	maxTranslate?: [number, number];
	/** Max rotation in degrees */
	maxRotate?: number;
	className?: string;
	style?: CSSProperties;
	inline?: boolean;
}

/**
 * Randomly nudges and rotates its children a little bit every idle step,
 * giving the hand-drawn "boiling" look of the games.
 */
export function Wiggle({
	children,
	frequency = 2,
	maxTranslate = [2, 1],
	maxRotate = 1,
	className,
	style,
	inline = true,
}: PropsWithChildren<WiggleProps>) {
	const step = useIdleStep(frequency);

	// biome-ignore lint/correctness/useExhaustiveDependencies: a new random transform every step is the point
	const transform = useMemo(() => {
		const translateFactor = Math.random() * 2 - 1;
		const rotation = (Math.random() * 2 - 1) * maxRotate;
		return `translate(${maxTranslate[0] * translateFactor}px, ${maxTranslate[1] * translateFactor}px) rotate(${rotation}deg)`;
	}, [step, maxRotate, maxTranslate[0], maxTranslate[1]]);

	return (
		<span
			className={className}
			style={{
				display: inline ? "inline-block" : "block",
				transform,
				...style,
			}}
		>
			{children}
		</span>
	);
}

/** Text where every character wiggles on its own, used for the game titles */
export function WigglingTitle({
	text,
	className,
	style,
	maxTranslate,
}: {
	text: string;
	className?: string;
	style?: CSSProperties;
	maxTranslate?: [number, number];
}) {
	return (
		<span className={className} style={{ whiteSpace: "nowrap", ...style }}>
			{Array.from(text).map((char, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: static text
				<Wiggle key={index} maxTranslate={maxTranslate}>
					<OutlinedText text={char} />
				</Wiggle>
			))}
		</span>
	);
}
