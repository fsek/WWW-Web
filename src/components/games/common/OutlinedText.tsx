import type { CSSProperties } from "react";

interface OutlinedTextProps {
	text: string;
	className?: string;
	style?: CSSProperties;
	strokeWidth?: number;
	strokeColor?: string;
}

/**
 * Text with an outline drawn behind the fill (two stacked copies of the text,
 * the one behind with a stroke).
 */
export function OutlinedText({
	text,
	className,
	style,
	strokeWidth = 1.5,
	strokeColor = "black",
}: OutlinedTextProps) {
	return (
		<span className={className} style={{ display: "inline-grid", ...style }}>
			<span
				aria-hidden
				style={{
					gridArea: "1 / 1",
					WebkitTextStroke: `${strokeWidth}px ${strokeColor}`,
					color: strokeColor,
				}}
			>
				{text}
			</span>
			<span style={{ gridArea: "1 / 1" }}>{text}</span>
		</span>
	);
}
