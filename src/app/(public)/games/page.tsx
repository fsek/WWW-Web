"use client";

import { Wiggle, WigglingTitle } from "@/components/games/common/Wiggle";
import { MOOSE_GAME_THUMBNAIL } from "@/components/games/moose-game/theme";
import Link from "next/link";
import type { ReactNode } from "react";

export default function GameChooserPage() {
	return (
		<div className="flex flex-1 flex-col landscape:flex-row">
			<GameTile image="/games/enclose-moose/img/logo.png">
				<Wiggle>
					<Link
						href="/games/enclose-moose"
						className="font-schoolbell inline-block rounded-full border border-white/40 bg-black/50 px-4 py-1 text-[40px] text-[var(--game-primary)] hover:bg-black/60"
					>
						<WigglingTitle text="enclose.moose" maxTranslate={[1, 0.5]} />
					</Link>
				</Wiggle>
			</GameTile>

			<div className="shrink-0 bg-[var(--game-primary)] portrait:h-px landscape:w-px" />

			<GameTile image={MOOSE_GAME_THUMBNAIL}>
				<Link
					href="/games/moose-game"
					className="font-nf-pixels inline-block rounded-full bg-[#f57c00] px-5 py-1 text-[40px] text-white hover:brightness-110"
				>
					Moose Game
				</Link>
			</GameTile>
		</div>
	);
}

function GameTile({ image, children }: { image: string; children: ReactNode }) {
	return (
		<div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
			<img
				src={image}
				alt=""
				className="absolute inset-0 size-full object-cover"
				draggable={false}
			/>
			<div className="absolute inset-0 bg-black/50" />
			<div className="absolute inset-0 flex items-center justify-center p-4 text-center">
				{children}
			</div>
		</div>
	);
}
