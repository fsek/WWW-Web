"use client";

import type { EncloseMooseLevelRead } from "@/api";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { SubmissionsChart } from "./SubmissionsChart";

export function levelName(level: EncloseMooseLevelRead, language: string) {
	return language.startsWith("sv") ? level.name_sv : level.name_en;
}

function formatDate(date: Date | string, language: string) {
	return new Intl.DateTimeFormat(
		language.startsWith("sv") ? "sv-SE" : "en-GB",
		{
			day: "numeric",
			month: "long",
			year: "numeric",
		},
	).format(new Date(date));
}

function SubmissionMark({ level }: { level: EncloseMooseLevelRead }) {
	if (!level.player_submission) return null;
	return (
		<span className="text-[23px]">
			{level.player_submission.player_score === level.optimal_score
				? "💎"
				: "✅"}
		</span>
	);
}

export function DayChooserDialog({
	open,
	onOpenChange,
	levels,
	currentLevelId,
	onChoose,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	levels: EncloseMooseLevelRead[];
	currentLevelId: number;
	onChoose: (index: number) => void;
}) {
	const { t, i18n } = useTranslation("main");
	const currentRef = useRef<HTMLButtonElement>(null);
	const dailies = levels.filter((level) => level.day_index != null);
	const bonusLevels = levels.filter((level) => level.day_index == null);

	useEffect(() => {
		if (!open) return;
		const frame = requestAnimationFrame(() =>
			currentRef.current?.scrollIntoView({ block: "center" }),
		);
		return () => cancelAnimationFrame(frame);
	}, [open]);

	const item = (level: EncloseMooseLevelRead, title: React.ReactNode) => {
		const isCurrent = level.level_id === currentLevelId;
		return (
			<button
				key={level.level_id}
				ref={isCurrent ? currentRef : undefined}
				type="button"
				onClick={() => {
					onChoose(levels.indexOf(level));
					onOpenChange(false);
				}}
				className={cn(
					"flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-[23px] hover:bg-accent",
					isCurrent && "bg-[rgb(255_193_7/0.39)] hover:bg-[rgb(255_193_7/0.5)]",
				)}
			>
				<span>{title}</span>
				<SubmissionMark level={level} />
			</button>
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="font-schoolbell flex max-h-[min(80dvh,700px)] flex-col gap-5 sm:max-w-xl">
				<DialogHeader className="sr-only">
					<DialogTitle>{t("games.enclose_moose.choose_level")}</DialogTitle>
					<DialogDescription>
						{t("games.enclose_moose.choose_level")}
					</DialogDescription>
				</DialogHeader>
				<div className="-mx-2 flex min-h-0 flex-col gap-5 overflow-y-auto px-2">
					{dailies.length > 0 && (
						<section className="flex flex-col gap-1">
							<h3 className="text-center text-[30px]">
								{t("games.enclose_moose.previous_days")}
							</h3>
							{dailies.map((level) =>
								item(
									level,
									<>
										{t("games.enclose_moose.day")} {level.day_index}{" "}
										<span className="text-[var(--game-primary)]">
											({formatDate(level.release_date, i18n.language)})
										</span>
									</>,
								),
							)}
						</section>
					)}
					{bonusLevels.length > 0 && (
						<section className="flex flex-col gap-1">
							<h3 className="text-center text-[30px]">
								{t("games.enclose_moose.bonus_levels")}
							</h3>
							{bonusLevels.map((level) =>
								item(level, levelName(level, i18n.language)),
							)}
						</section>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}

export function HelpDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { t } = useTranslation("main");
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="font-schoolbell">
				<DialogHeader>
					<DialogTitle className="text-center text-[30px] font-normal">
						{t("games.enclose_moose.how_to_play")}
					</DialogTitle>
					<DialogDescription className="text-left text-[23px] text-foreground">
						{t("games.enclose_moose.instruction")}
					</DialogDescription>
				</DialogHeader>
			</DialogContent>
		</Dialog>
	);
}

export function SubmitErrorDialog({
	message,
	onClose,
}: {
	message: string | null;
	onClose: () => void;
}) {
	const { t } = useTranslation("main");
	return (
		<Dialog open={message !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="font-schoolbell">
				<DialogHeader>
					<DialogTitle className="text-center text-[30px] font-normal">
						{t("games.enclose_moose.submit_error_title")}
					</DialogTitle>
					<DialogDescription className="whitespace-pre-line text-left text-[23px] text-foreground">
						{t("games.enclose_moose.submit_error_text")} "{message}"
					</DialogDescription>
				</DialogHeader>
			</DialogContent>
		</Dialog>
	);
}

/** The result of the player's submission compared to all other players */
export function SubmitDialog({
	open,
	onOpenChange,
	level,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	level: EncloseMooseLevelRead;
}) {
	const { t } = useTranslation("main");
	const submission = level.player_submission;
	const optimalScore = level.optimal_score;
	if (!submission || optimalScore == null) return null;

	const distribution = new Map<number, number>(
		Object.entries(level.score_distribution ?? {}).map(([score, count]) => [
			Number(score),
			count,
		]),
	);
	if (distribution.size === 0) distribution.set(submission.player_score, 1);
	const minScore = Math.min(...distribution.keys());
	for (let score = minScore + 1; score <= optimalScore; score++) {
		if (!distribution.has(score)) distribution.set(score, 0);
	}

	let total = 0;
	let lessOrEqual = 0;
	for (const [score, count] of distribution) {
		total += count;
		if (score <= submission.player_score) lessOrEqual += count;
	}
	const percentile = total === 0 ? 1 : lessOrEqual / total;

	let grade: string;
	if (submission.player_score === optimalScore) {
		grade = `${t("games.enclose_moose.perfect")} 💎`;
	} else if (percentile >= 0.75) {
		grade = `${t("games.enclose_moose.pretty_good")} ✅`;
	} else if (percentile >= 0.5) {
		grade = `${t("games.enclose_moose.not_bad")} ✅`;
	} else if (percentile >= 0.25) {
		grade = `${t("games.enclose_moose.not_the_worst")} ✅`;
	} else {
		grade = `${t("games.enclose_moose.come_on")} ✅`;
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="font-schoolbell max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle className="text-center text-[25px] font-normal">
						{grade}
					</DialogTitle>
					<DialogDescription className="sr-only">
						{t("games.enclose_moose.statistics")}
					</DialogDescription>
				</DialogHeader>
				<div className="px-2.5 pb-4 text-[23px]">
					<p className="pb-5">
						{t("games.enclose_moose.better_than")}{" "}
						<b>{Math.trunc(percentile * 100)}</b>
						{t("games.enclose_moose.percent_of_players")}
					</p>
					<p>
						{t("games.enclose_moose.your_score")}:{" "}
						<b className="text-[var(--game-primary)]">
							{submission.player_score}
						</b>
					</p>
					<p>
						{t("games.enclose_moose.optimal_score")}:{" "}
						<b className="text-[#2e7d32]">{optimalScore}</b>
					</p>
				</div>
				{open && (
					<SubmissionsChart
						scoreDistribution={distribution}
						playerScore={submission.player_score}
						optimalScore={optimalScore}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}
