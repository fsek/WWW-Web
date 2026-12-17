"use client";

import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

interface GameAppBarProps {
	title: ReactNode;
	backHref: string;
	/** Optional wrapper for the back button, e.g. to make it wiggle */
	wrapBack?: (button: ReactNode) => ReactNode;
	actions?: ReactNode;
	className?: string;
}

/** Top bar of a game screen, in the style of the original app's app bar */
export function GameAppBar({
	title,
	backHref,
	wrapBack = (button) => button,
	actions,
	className,
}: GameAppBarProps) {
	return (
		<div
			className={cn(
				"flex h-14 shrink-0 items-center gap-2 bg-[var(--game-app-bar)] px-1 text-black dark:text-white",
				className,
			)}
		>
			{wrapBack(
				<Link
					href={backHref}
					aria-label="Back"
					className="inline-flex size-10 items-center justify-center rounded-full hover:bg-black/10"
				>
					<ArrowLeft className="size-6" />
				</Link>,
			)}
			<div className="min-w-0 flex-1 truncate text-[22px]">{title}</div>
			{actions && <div className="flex items-center">{actions}</div>}
		</div>
	);
}

export function AppBarIconButton({
	label,
	onClick,
	children,
}: {
	label: string;
	onClick: () => void;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			onClick={onClick}
			className="inline-flex size-10 items-center justify-center rounded-full hover:bg-black/10"
		>
			{children}
		</button>
	);
}
