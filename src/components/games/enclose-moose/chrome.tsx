"use client";

import { cn } from "@/lib/utils";
import type { CSSProperties, ReactNode } from "react";
import { GameAppBar } from "../common/GameAppBar";
import { OutlinedText } from "../common/OutlinedText";
import { Wiggle, WigglingTitle } from "../common/Wiggle";

export const BOARD_BACKGROUND = "#00501f";
export const PLACEHOLDER_BACKGROUND = "#014421";

/** The app bar of enclose.moose, with a wiggling title */
export function EncloseMooseAppBar() {
	return (
		<GameAppBar
			backHref="/games"
			className="text-white dark:text-white"
			wrapBack={(button) => <Wiggle>{button}</Wiggle>}
			title={
				<WigglingTitle
					text="enclose.moose"
					className="font-schoolbell text-[clamp(28px,8vw,42px)] leading-none"
				/>
			}
		/>
	);
}

/** A round white icon button that wiggles */
export function IconButton({
	label,
	onClick,
	disabled,
	hidden,
	children,
}: {
	label: string;
	onClick?: () => void;
	disabled?: boolean;
	/** Hidden but still taking up space */
	hidden?: boolean;
	children: ReactNode;
}) {
	return (
		<Wiggle style={{ visibility: hidden ? "hidden" : undefined }}>
			<button
				type="button"
				aria-label={label}
				title={label}
				onClick={onClick}
				disabled={disabled || hidden}
				className="inline-flex size-12 items-center justify-center rounded-full text-white enabled:hover:bg-white/10 [&_svg]:size-[30px]"
			>
				{children}
			</button>
		</Wiggle>
	);
}

/** Wiggling outlined label text */
export function Label({
	text,
	className,
	style,
	highlight,
}: {
	text: string;
	className?: string;
	style?: CSSProperties;
	/** Glow, fading out when it turns off */
	highlight?: boolean;
}) {
	return (
		<Wiggle>
			<span
				className={cn(
					"font-schoolbell whitespace-nowrap text-white",
					className,
				)}
				style={{
					textShadow: highlight ? "0 0 47px white" : "0 0 47px transparent",
					transition: highlight ? "none" : "text-shadow 1s ease-out",
					...style,
				}}
			>
				<OutlinedText text={text} />
			</span>
		</Wiggle>
	);
}

/** Size of the large texts, scaled down on narrow screens */
export const LARGE_TEXT = "text-[clamp(18px,6.5vw,30px)] leading-tight";
export const MEDIUM_TEXT = "text-[clamp(16px,5.5vw,25px)] leading-tight";

/** The dark green outlined buttons below the board */
export function OutlinedIconButton({
	icon,
	text,
	onClick,
	disabled,
	hidden,
}: {
	icon: ReactNode;
	text: string;
	onClick?: () => void;
	disabled?: boolean;
	hidden?: boolean;
}) {
	return (
		<Wiggle style={{ visibility: hidden ? "hidden" : undefined }}>
			<button
				type="button"
				onClick={onClick}
				disabled={disabled || hidden}
				className={cn(
					"font-schoolbell inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#79747e] px-3 py-0.5 font-bold text-[var(--game-primary)] [&_svg]:size-[0.9em]",
					MEDIUM_TEXT,
					disabled
						? "bg-[rgb(14_60_32/0.78)]"
						: "bg-[rgb(21_84_45/0.78)] hover:bg-[rgb(21_84_45/0.95)]",
				)}
			>
				{icon}
				<OutlinedText text={text} />
			</button>
		</Wiggle>
	);
}
