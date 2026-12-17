"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const DEFAULT_BAR_COLOR = "#2196f3";
const OPTIMAL_BAR_COLOR = "#2e7d32";
const TOOLTIP_MS = 4000;
const TOOLTIP_FADE_MS = 200;
/** Bars get thinner with more scores, but not thinner than this (then the chart scrolls) */
const MIN_BAR_SLOT = 14;

/**
 * Bar chart of how many players got each score. The bar of the player's score
 * shows a tooltip at first; tapping a bar shows its tooltip for a while.
 */
export function SubmissionsChart({
	scoreDistribution,
	playerScore,
	optimalScore,
}: {
	/** Score -> number of players, with every score from the lowest to the optimal */
	scoreDistribution: Map<number, number>;
	playerScore: number;
	optimalScore: number;
}) {
	const { t } = useTranslation("main");
	const entries = [...scoreDistribution.entries()].sort((a, b) => a[0] - b[0]);
	const maxOccurrence = Math.max(1, ...entries.map(([, count]) => count));

	const [shownTooltip, setShownTooltip] = useState<number | null>(playerScore);
	const [tooltipVisible, setTooltipVisible] = useState(true);
	const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

	const showTooltip = (score: number) => {
		for (const timer of timers.current) clearTimeout(timer);
		setShownTooltip(score);
		setTooltipVisible(true);
		timers.current = [
			setTimeout(() => setTooltipVisible(false), TOOLTIP_MS),
			setTimeout(() => setShownTooltip(null), TOOLTIP_MS + TOOLTIP_FADE_MS),
		];
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: only when opened
	useEffect(() => {
		showTooltip(playerScore);
		return () => {
			for (const timer of timers.current) clearTimeout(timer);
		};
	}, []);

	const barColor = (score: number) =>
		score === playerScore
			? "var(--game-primary)"
			: score === optimalScore
				? OPTIMAL_BAR_COLOR
				: DEFAULT_BAR_COLOR;

	return (
		<div className="font-schoolbell flex h-[300px] w-full gap-1">
			{/* y axis */}
			<div className="flex items-center">
				<span className="-rotate-180 text-xl [writing-mode:vertical-rl]">
					{t("games.enclose_moose.occurrence")}
				</span>
			</div>
			<div className="flex flex-col justify-between pt-16 pb-14 text-right text-base">
				<span>{maxOccurrence}</span>
				<span>0</span>
			</div>

			<div className="flex min-w-0 flex-1 flex-col">
				<div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
					<div
						className="flex h-full flex-col"
						style={{ minWidth: entries.length * MIN_BAR_SLOT }}
					>
						<div className="flex min-h-0 flex-1 items-end pt-16">
							{entries.map(([score, count], index) => (
								<button
									key={score}
									type="button"
									className="relative flex h-full flex-1 min-w-0 items-end justify-center"
									onClick={() => showTooltip(score)}
									aria-label={`${t("games.enclose_moose.score")} ${score}: ${count}`}
								>
									<div
										className="w-[70%] rounded-t"
										style={{
											height: `${(count / maxOccurrence) * 100}%`,
											backgroundColor: barColor(score),
										}}
									/>
									{shownTooltip === score && (
										<div
											className={`pointer-events-none absolute z-10 rounded-xl border border-black px-3 py-1 text-center text-lg whitespace-pre text-white transition-opacity ${
												// Keep the tooltips of the outermost bars inside the chart
												index < entries.length / 3
													? "left-0"
													: index >= (entries.length * 2) / 3
														? "right-0"
														: ""
											}`}
											style={{
												bottom: `calc(${(count / maxOccurrence) * 100}% + 8px)`,
												backgroundColor: barColor(score),
												opacity: tooltipVisible ? 1 : 0,
												transitionDuration: tooltipVisible
													? "0ms"
													: `${TOOLTIP_FADE_MS}ms`,
											}}
										>
											{`${t("games.enclose_moose.score")}: ${score}\n${t("games.enclose_moose.occurrences")}: ${count}`}
										</div>
									)}
								</button>
							))}
						</div>
						{/* x axis labels, only the lowest and the highest score */}
						<div className="flex h-7 items-start justify-between pt-1 text-base">
							<span>{entries[0]?.[0]}</span>
							<span>{entries[entries.length - 1]?.[0]}</span>
						</div>
					</div>
				</div>
				<div className="h-7 text-center text-xl">
					{t("games.enclose_moose.score")}
				</div>
			</div>
		</div>
	);
}
