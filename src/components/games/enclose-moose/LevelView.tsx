"use client";

import type { EncloseMooseLevelRead } from "@/api";
import { mooseSubmitSolutionMutation } from "@/api/@tanstack/react-query.gen";
import getErrorMessage from "@/help_functions/getErrorMessage";
import { cn } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";
import {
	CalendarDays,
	ChartColumn,
	ChevronLeft,
	ChevronRight,
	CircleHelp,
	CornerDownLeft,
	RotateCcw,
	Star,
} from "lucide-react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { OutlinedText } from "../common/OutlinedText";
import { Wiggle } from "../common/Wiggle";
import { Board } from "./Board";
import { ThoughtBubble } from "./ThoughtBubble";
import { getMooseVoiceline } from "./assets";
import { type ArrowSpec, BoardRenderer } from "./boardRenderer";
import { useCallCounter } from "./callCounter";
import {
	BOARD_BACKGROUND,
	IconButton,
	LARGE_TEXT,
	Label,
	MEDIUM_TEXT,
	OutlinedIconButton,
} from "./chrome";
import {
	DayChooserDialog,
	HelpDialog,
	SubmitDialog,
	SubmitErrorDialog,
	levelName,
} from "./dialogs";
import { EncloseGrid, type Tile } from "./grid";

const THOUGHT_CLOUD_WIDTH = 150;
const ESCAPE_ARROW_COLOR = "rgba(255, 255, 255, 0.86)";

function setEquals<T>(a: Set<T>, b: Set<T>) {
	return a.size === b.size && [...a].every((value) => b.has(value));
}

/** Plays a voiceline and resolves with its duration in ms once it is known */
function playVoiceline(audio: HTMLAudioElement, url: string): Promise<number> {
	return new Promise((resolve) => {
		const done = () => {
			audio.removeEventListener("loadedmetadata", done);
			audio.removeEventListener("error", failed);
			resolve(Number.isFinite(audio.duration) ? audio.duration * 1000 : 3000);
		};
		const failed = () => {
			audio.removeEventListener("loadedmetadata", done);
			audio.removeEventListener("error", failed);
			resolve(3000);
		};
		audio.addEventListener("loadedmetadata", done);
		audio.addEventListener("error", failed);
		audio.pause();
		audio.src = url;
		audio.play().catch(() => {});
	});
}

interface LevelViewProps {
	level: EncloseMooseLevelRead;
	levels: EncloseMooseLevelRead[];
	onNavigate: (index: number) => void;
	onLevelUpdated: (level: EncloseMooseLevelRead) => void;
}

export function LevelView({
	level: initialLevel,
	levels,
	onNavigate,
	onLevelUpdated,
}: LevelViewProps) {
	const { t, i18n } = useTranslation("main");
	const [level, setLevel] = useState(initialLevel);
	const hasSubmitted = level.player_submission != null;

	const [{ grid, renderer }] = useState(() => {
		const grid = new EncloseGrid(
			initialLevel.encoded_grid,
			initialLevel.wall_budget,
		);
		const renderer = new BoardRenderer(grid, initialLevel.level_id);
		grid.tileListener = (tile, previous) =>
			renderer.onTileChange(tile, previous);
		return { grid, renderer };
	});
	const [, rerender] = useReducer((x: number) => x + 1, 0);
	useEffect(() => {
		grid.changeListener = rerender;
		return () => {
			grid.changeListener = null;
		};
	}, [grid]);

	const [bestScore, setBestScore] = useState<number | null>(null);
	const bestScoreRef = useRef<number | null>(null);
	const bestSolution = useRef<Set<number> | null>(null);

	const openCounter = useCallCounter<string, number>();
	const tooltipCounter = useCallCounter<number, number>();
	const portalCounter = useCallCounter<number, [number, number]>();

	const [mooseThought, setMooseThought] = useState("");
	const audioRef = useRef<HTMLAudioElement | null>(null);
	useEffect(() => {
		const audio = new Audio();
		audioRef.current = audio;
		return () => {
			audio.pause();
			audioRef.current = null;
		};
	}, []);

	const [dialog, setDialog] = useState<"days" | "help" | "submit" | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const updateScore = useCallback(
		(oldScore: number | null) => {
			if (grid.score === null) return;
			if (grid.score !== oldScore) {
				openCounter.increment("score", 0, 1000);
				if (
					bestScoreRef.current === null ||
					grid.score > bestScoreRef.current
				) {
					bestScoreRef.current = grid.score;
					setBestScore(grid.score);
					bestSolution.current = grid.getWallIndices();
				}
			}
		},
		[grid, openCounter],
	);

	// Only needed if the level is enclosed from the start
	// biome-ignore lint/correctness/useExhaustiveDependencies: on mount
	useEffect(() => updateScore(null), []);

	const changeToSolution = (solution: Iterable<number>) => {
		const oldScore = grid.score;
		grid.reset(false);
		for (const flatIndex of solution) {
			const tile = grid.flatGrid[flatIndex];
			if (tile) grid.toggleWall(tile, false);
		}
		grid.updateEnclosure();
		updateScore(oldScore);
	};

	const tapTile = async (tile: Tile) => {
		if (grid.wallsLeft === 0 && tile.isGrass) {
			openCounter.increment("walls", 0, 1000);
		} else if (tile.canToggleWall) {
			const oldScore = grid.score;
			grid.toggleWall(tile);
			updateScore(oldScore);
		}

		if (tile.isPortal && tile.portalIndex !== null) {
			const portalIndex = tile.portalIndex;
			for (const otherTile of grid.portals.get(portalIndex) ?? []) {
				const shown = portalCounter.getValue(portalIndex);
				const isOtherPortalShown =
					shown !== undefined && shown[0] !== tile.index;
				if (otherTile.index === tile.index || isOtherPortalShown) continue;
				portalCounter.increment(portalIndex, [tile.index, otherTile.index]);
			}
		}

		if (tile.isMoose && audioRef.current) {
			const [text, url] = getMooseVoiceline(grid.escapePath === null);
			setMooseThought(text);
			const duration = await playVoiceline(audioRef.current, url);
			if (grid.escapePath !== null) {
				openCounter.increment("escape", 0, duration);
			}
			openCounter.increment("thinking", 0, duration);
		}

		if (tile.isBonus && tile.bonusScore !== 0) {
			tooltipCounter.increment(tile.index, tile.bonusScore);
		}
	};

	const { mutateAsync: submitSolution, isPending: isSubmitting } = useMutation(
		mooseSubmitSolutionMutation(),
	);

	const submit = async () => {
		// The best solution found is the one that is submitted
		if (bestSolution.current !== null) changeToSolution(bestSolution.current);
		const solution = [...grid.getWallIndices()];

		try {
			const response = await submitSolution({
				body: { player_solution: solution },
				path: { level_id: level.level_id },
			});
			setLevel(response);
			onLevelUpdated(response);
			setDialog("submit");
		} catch (error) {
			setSubmitError(getErrorMessage(error as Error | object, t));
		}
	};

	// Arrows drawn on the board
	const arrows: ArrowSpec[] = [];
	if (grid.escapePath) {
		arrows.push({
			key: "escape",
			flatIndices: grid.escapePath.map((tile) => tile.index),
			visible: openCounter.isNotEmpty("escape"),
			portalIndex: null,
			color: ESCAPE_ARROW_COLOR,
			showArrowHead: true,
			extraLength: 1,
			extraDirection: grid.escapeDirection,
		});
	}
	for (const portalIndex of portalCounter.keys()) {
		const connection = portalCounter.getValue(portalIndex);
		if (!connection) continue;
		arrows.push({
			key: `portal-${portalIndex}-${connection.join(",")}`,
			flatIndices: connection,
			visible: portalCounter.isNotEmpty(portalIndex),
			portalIndex,
			color: "",
			showArrowHead: false,
			extraLength: 0,
			extraDirection: null,
			onDisappear: () => portalCounter.remove(portalIndex),
		});
	}
	useEffect(() => {
		renderer.setArrows(arrows);
	});

	const isCurrentBest =
		bestScore === grid.score || bestSolution.current === null;
	const isNotShowingYours =
		hasSubmitted &&
		!setEquals(
			grid.getWallIndices(),
			new Set(level.player_submission?.player_solution ?? []),
		);
	const levelIndex = levels.findIndex((l) => l.level_id === level.level_id);

	const topBar = (interactive: boolean) => (
		<div
			className="flex flex-col items-center p-1.5"
			aria-hidden={!interactive}
		>
			<div className="flex w-full items-center justify-between">
				<IconButton
					label={t("games.enclose_moose.choose_level")}
					onClick={() => setDialog("days")}
				>
					<CalendarDays />
				</IconButton>
				<IconButton
					label={t("games.enclose_moose.statistics")}
					hidden={!hasSubmitted}
					onClick={() => setDialog("submit")}
				>
					<ChartColumn />
				</IconButton>
				<div className="flex min-w-0 items-center">
					<IconButton
						label={t("games.enclose_moose.previous_level")}
						hidden={levelIndex <= 0}
						onClick={() => onNavigate(levelIndex - 1)}
					>
						<ChevronLeft />
					</IconButton>
					<Label
						className={LARGE_TEXT}
						text={
							level.day_index != null
								? `${t("games.enclose_moose.day")} ${level.day_index}`
								: t("games.enclose_moose.bonus")
						}
					/>
					<IconButton
						label={t("games.enclose_moose.next_level")}
						hidden={levelIndex >= levels.length - 1}
						onClick={() => onNavigate(levelIndex + 1)}
					>
						<ChevronRight />
					</IconButton>
				</div>
				<IconButton
					label={t("games.enclose_moose.reset")}
					onClick={() => grid.reset()}
				>
					<RotateCcw />
				</IconButton>
				<IconButton
					label={t("games.enclose_moose.how_to_play")}
					onClick={() => setDialog("help")}
				>
					<CircleHelp />
				</IconButton>
			</div>
			<Label
				className={cn(MEDIUM_TEXT, "whitespace-normal text-center")}
				style={{ color: "yellow" }}
				text={levelName(level, i18n.language)}
			/>
		</div>
	);

	return (
		<div
			className="relative flex min-h-0 flex-1 flex-col"
			style={{ backgroundColor: BOARD_BACKGROUND }}
		>
			{/* The board may reach into the top bar area, but never past it */}
			<div className="flex min-h-0 flex-1 flex-col overflow-hidden">
				{/* Invisible copy of the top bar, reserving its space */}
				<div className="invisible">{topBar(false)}</div>

				<div className="min-h-0 flex-1">
					<Board
						grid={grid}
						renderer={renderer}
						onTapTile={tapTile}
						overlay={(cellSize) => (
							<>
								<ThoughtBubble
									className="absolute"
									isVisible={openCounter.isNotEmpty("thinking")}
									text={mooseThought}
									style={{
										left:
											(grid.mooseTile.columnIndex - 0.5) * cellSize -
											THOUGHT_CLOUD_WIDTH / 2,
										width: 1.5 * cellSize + THOUGHT_CLOUD_WIDTH,
										bottom:
											(grid.gridHeight - grid.mooseTile.rowIndex) * cellSize +
											20,
									}}
								/>
								{tooltipCounter.keys().map((tileIndex) => {
									const tile = grid.flatGrid[tileIndex];
									const bonus = tooltipCounter.getValue(tileIndex) ?? 0;
									return (
										<div
											key={tileIndex}
											className="pointer-events-none absolute flex justify-center"
											style={{
												left: tile.columnIndex * cellSize - cellSize * 2,
												width: cellSize * 5,
												top: tile.rowIndex * cellSize - 25,
											}}
										>
											<div
												className="transition-opacity duration-150"
												style={{
													opacity: tooltipCounter.isNotEmpty(tileIndex) ? 1 : 0,
												}}
												onTransitionEnd={() => {
													if (!tooltipCounter.isNotEmpty(tileIndex)) {
														tooltipCounter.remove(tileIndex);
													}
												}}
											>
												<Label
													className="text-lg leading-none"
													text={`${bonus > 0 ? "+" : ""}${bonus} ${t("games.enclose_moose.if_enclosed")}`}
												/>
											</div>
										</div>
									);
								})}
							</>
						)}
					/>
				</div>
			</div>

			{/* Bottom bar */}
			<div className="flex flex-col gap-1.5 px-4 pt-2.5 pb-4">
				<div className="flex items-center justify-between gap-1">
					<Label
						className={LARGE_TEXT}
						highlight={openCounter.isNotEmpty("walls")}
						text={`${t("games.enclose_moose.walls")}: ${grid.wallsLeft}/${grid.wallBudget}`}
					/>
					<Wiggle
						style={{
							visibility:
								!hasSubmitted && grid.escapePath === null
									? undefined
									: "hidden",
						}}
					>
						<button
							type="button"
							onClick={submit}
							disabled={
								isSubmitting || hasSubmitted || grid.escapePath !== null
							}
							className={cn(
								"font-schoolbell rounded-[5px] bg-[#f57c00] px-4 py-1 text-white hover:brightness-110 disabled:opacity-70",
								LARGE_TEXT,
							)}
						>
							<OutlinedText text={t("games.enclose_moose.submit")} />
						</button>
					</Wiggle>
					<Label
						className={LARGE_TEXT}
						highlight={openCounter.isNotEmpty("score")}
						text={`${t("games.enclose_moose.score")}: ${grid.score ?? "N/A"}`}
					/>
				</div>
				<div className="flex items-center justify-between gap-1">
					<OutlinedIconButton
						hidden={!hasSubmitted || grid.score === level.optimal_score}
						disabled={level.optimal_solution == null}
						onClick={() =>
							level.optimal_solution && changeToSolution(level.optimal_solution)
						}
						icon={<Star fill="currentColor" />}
						text={`${t("games.enclose_moose.optimal")}: ${level.optimal_score}`}
					/>
					<OutlinedIconButton
						hidden={!(isNotShowingYours || !isCurrentBest)}
						onClick={() => {
							const solution = hasSubmitted
								? level.player_submission?.player_solution
								: bestSolution.current;
							if (solution) changeToSolution(solution);
						}}
						icon={<CornerDownLeft />}
						text={
							hasSubmitted
								? `${t("games.enclose_moose.your_solution")}: ${level.player_submission?.player_score}`
								: `${t("games.enclose_moose.your_best")}: ${bestScore}`
						}
					/>
				</div>
			</div>

			{/* The top bar is drawn above the board, which may reach into it */}
			<div className="absolute inset-x-0 top-0">{topBar(true)}</div>

			<DayChooserDialog
				open={dialog === "days"}
				onOpenChange={(open) => setDialog(open ? "days" : null)}
				levels={levels}
				currentLevelId={level.level_id}
				onChoose={onNavigate}
			/>
			<HelpDialog
				open={dialog === "help"}
				onOpenChange={(open) => setDialog(open ? "help" : null)}
			/>
			<SubmitDialog
				open={dialog === "submit"}
				onOpenChange={(open) => setDialog(open ? "submit" : null)}
				level={level}
			/>
			<SubmitErrorDialog
				message={submitError}
				onClose={() => setSubmitError(null)}
			/>
		</div>
	);
}
