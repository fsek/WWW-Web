"use client";

import type { EncloseMooseLevelRead } from "@/api";
import { mooseGetAllLevelsOptions } from "@/api/@tanstack/react-query.gen";
import { Spinner } from "@/components/Spinner";
import { useQuery } from "@tanstack/react-query";
import {
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	CircleHelp,
	RotateCcw,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useIdleValue } from "../common/IdleClock";
import { LevelView } from "./LevelView";
import { ThoughtBubble } from "./ThoughtBubble";
import { stateIdleFrames } from "./assets";
import { preloadAllFrames } from "./boardRenderer";
import {
	EncloseMooseAppBar,
	IconButton,
	LARGE_TEXT,
	Label,
	MEDIUM_TEXT,
	PLACEHOLDER_BACKGROUND,
} from "./chrome";
import { HelpDialog } from "./dialogs";
import { CellType } from "./grid";

/** Daily levels first, then the bonus levels */
function orderLevels(levels: EncloseMooseLevelRead[]) {
	return [
		...levels.filter((level) => level.day_index != null),
		...levels.filter((level) => level.day_index == null),
	];
}

export function EncloseMoose() {
	const { data, error, isPending } = useQuery({
		...mooseGetAllLevelsOptions(),
		refetchOnWindowFocus: false,
	});
	const [levels, setLevels] = useState<EncloseMooseLevelRead[] | null>(null);
	const [index, setIndex] = useState(0);

	useEffect(() => {
		preloadAllFrames();
	}, []);

	useEffect(() => {
		if (data && levels === null) setLevels(orderLevels(data));
	}, [data, levels]);

	let content: React.ReactNode;
	if (error) {
		content = <Placeholder reason="connectionError" />;
	} else if (isPending || levels === null) {
		content = <Placeholder reason="loading" />;
	} else if (levels.length === 0) {
		content = <Placeholder reason="noLevels" />;
	} else {
		const level = levels[Math.min(index, levels.length - 1)];
		content = (
			<LevelView
				key={level.level_id}
				level={level}
				levels={levels}
				onNavigate={setIndex}
				onLevelUpdated={(updated) =>
					setLevels((current) =>
						(current ?? []).map((l) =>
							l.level_id === updated.level_id ? updated : l,
						),
					)
				}
			/>
		);
	}

	return (
		<>
			<EncloseMooseAppBar />
			{content}
		</>
	);
}

function Placeholder({
	reason,
}: {
	reason: "loading" | "noLevels" | "connectionError";
}) {
	const { t } = useTranslation("main");
	const [helpOpen, setHelpOpen] = useState(false);
	const idleValue = useIdleValue();
	const mooseFrames = stateIdleFrames(CellType.moose, true);
	const mooseFrame = mooseFrames[Math.floor(idleValue * mooseFrames.length)];

	return (
		<div
			className="flex min-h-0 flex-1 flex-col justify-between"
			style={{ backgroundColor: PLACEHOLDER_BACKGROUND }}
		>
			<div className="flex flex-col items-center p-1.5">
				<div className="flex w-full items-center justify-between">
					<IconButton label={t("games.enclose_moose.choose_level")} disabled>
						<CalendarDays />
					</IconButton>
					<div className="flex items-center">
						<IconButton
							label={t("games.enclose_moose.previous_level")}
							disabled
						>
							<ChevronLeft />
						</IconButton>
						<Label
							className={MEDIUM_TEXT}
							text={`${t("games.enclose_moose.day")} ???`}
						/>
						<IconButton label={t("games.enclose_moose.next_level")} disabled>
							<ChevronRight />
						</IconButton>
					</div>
					<IconButton label={t("games.enclose_moose.reset")} disabled>
						<RotateCcw />
					</IconButton>
					<IconButton
						label={t("games.enclose_moose.how_to_play")}
						onClick={() => setHelpOpen(true)}
					>
						<CircleHelp />
					</IconButton>
				</div>
				<Label className="text-xl" style={{ color: "yellow" }} text="???" />
			</div>

			<div className="relative flex min-h-0 flex-1 items-center justify-center">
				{reason === "loading" ? (
					<Spinner className="text-white" />
				) : (
					<>
						<img
							src={mooseFrame}
							alt=""
							width={42}
							height={42}
							className="pixelated"
							draggable={false}
						/>
						<ThoughtBubble
							className="absolute top-1/2 left-1/2 w-[200px]"
							style={{
								transform:
									"translate(calc(-50% - 15px), calc(-100% - 115px + 21px))",
							}}
							color="rgba(255, 255, 255, 0.71)"
							text={
								reason === "noLevels"
									? t("games.enclose_moose.no_levels")
									: t("games.enclose_moose.error_levels")
							}
						/>
					</>
				)}
			</div>

			<div className="flex items-center justify-between gap-1 px-4 pt-2.5 pb-4">
				<Label
					className={LARGE_TEXT}
					text={`${t("games.enclose_moose.walls")}: ?/?`}
				/>
				<Label
					className={LARGE_TEXT}
					text={`${t("games.enclose_moose.score")}: ?`}
				/>
			</div>

			<HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
		</div>
	);
}
