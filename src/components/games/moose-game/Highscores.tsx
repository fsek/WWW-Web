"use client";

import {
	gameGetAllScoresOptions,
	gameGetAllScoresQueryKey,
	getMeOptions,
	getMeQueryKey,
	updateSelfMutation,
} from "@/api/@tanstack/react-query.gen";
import { LoadingErrorCard } from "@/components/LoadingErrorCard";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GameAppBar } from "../common/GameAppBar";

const MEDALS = [
	{ src: "/games/moose-game/img/gold_medal.png", width: 36 },
	{ src: "/games/moose-game/img/silver_medal.png", width: 30 },
	{ src: "/games/moose-game/img/bronze_medal.png", width: 25 },
];

export function Highscores() {
	const { t } = useTranslation("main");
	const router = useRouter();
	const queryClient = useQueryClient();

	const { data: me } = useQuery(getMeOptions());
	const scoresQuery = useQuery(gameGetAllScoresOptions());

	const [search, setSearch] = useState("");
	const [searchFocus, setSearchFocus] = useState(false);
	const searchRef = useRef<HTMLInputElement>(null);

	/** null: closed. Otherwise whether cancelling should leave the page */
	const [nameDialog, setNameDialog] = useState<null | {
		leaveOnCancel: boolean;
	}>(null);
	const askedForName = useRef(false);

	// New players have to choose a nickname before seeing the highscores
	useEffect(() => {
		if (me && me.moose_game_name === "" && !askedForName.current) {
			askedForName.current = true;
			setNameDialog({ leaveOnCancel: true });
		}
	}, [me]);

	const { mutate: updateName } = useMutation({
		...updateSelfMutation(),
		onSettled: () => {
			queryClient.invalidateQueries({ queryKey: getMeQueryKey() });
			queryClient.invalidateQueries({ queryKey: gameGetAllScoresQueryKey() });
		},
	});

	const allScores = useMemo(
		() =>
			[...(scoresQuery.data ?? [])].sort(
				(a, b) => b.moose_game_score - a.moose_game_score,
			),
		[scoresQuery.data],
	);

	const results = useMemo(() => {
		const terms = search.toLowerCase().trim().split(/\s+/);
		return allScores
			.map((score, rank) => ({ score, rank }))
			.filter(({ score }) =>
				terms.every((term) =>
					score.moose_game_name.toLowerCase().includes(term),
				),
			);
	}, [allScores, search]);

	return (
		<>
			<GameAppBar
				backHref="/games/moose-game"
				title={t("games.moose_game.highscore_title")}
			/>

			<div className="flex min-h-0 flex-1 flex-col">
				<div className="relative border-b">
					<button
						type="button"
						className="absolute top-1/2 left-2 -translate-y-1/2 p-1"
						aria-label={t("games.moose_game.search")}
						onMouseDown={(event) => event.preventDefault()}
						onClick={() =>
							searchFocus
								? searchRef.current?.blur()
								: searchRef.current?.focus()
						}
					>
						{searchFocus ? (
							<ArrowLeft className="size-5" />
						) : (
							<Search className="size-5" />
						)}
					</button>
					<input
						ref={searchRef}
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						onFocus={() => setSearchFocus(true)}
						onBlur={() => setSearchFocus(false)}
						placeholder={t("games.moose_game.search")}
						className="h-14 w-full bg-transparent px-11 text-xl outline-none"
					/>
					{search.length > 0 && (
						<button
							type="button"
							className="absolute top-1/2 right-2 -translate-y-1/2 p-1"
							aria-label={t("games.moose_game.clear_search")}
							onClick={() => {
								setSearch("");
								searchRef.current?.blur();
							}}
						>
							<X className="size-5" />
						</button>
					)}
				</div>

				<div className="min-h-0 flex-1 overflow-y-auto p-1">
					{scoresQuery.isPending ? (
						<LoadingErrorCard />
					) : scoresQuery.error ? (
						<LoadingErrorCard error={scoresQuery.error} />
					) : results.length === 0 ? (
						<p className="p-8 text-center">{t("games.moose_game.no_items")}</p>
					) : (
						<ul className="flex flex-col gap-1">
							{results.map(({ score, rank }) => {
								const isSelf =
									me != null &&
									score.moose_game_name === me.moose_game_name &&
									score.moose_game_score === me.moose_game_score;
								const medal = MEDALS[rank];

								return (
									<li key={rank}>
										<button
											type="button"
											disabled={!isSelf}
											onClick={() => setNameDialog({ leaveOnCancel: false })}
											className={cn(
												"flex w-full items-center gap-4 border border-[#f77e14] px-4 py-2 text-left",
												isSelf
													? "cursor-pointer bg-[var(--game-primary)] text-black dark:text-white"
													: "bg-card",
											)}
										>
											<span className="flex w-10 shrink-0 justify-center">
												{medal ? (
													<img
														src={medal.src}
														alt={`${rank + 1}.`}
														width={medal.width}
													/>
												) : (
													`${rank + 1}.`
												)}
											</span>
											<span className="min-w-0 flex-1 truncate text-xl">
												{score.moose_game_name}
											</span>
											<span className="text-xl">{score.moose_game_score}</span>
										</button>
									</li>
								);
							})}
						</ul>
					)}
				</div>
			</div>

			<NicknameDialog
				open={nameDialog !== null}
				initialName={me?.moose_game_name ?? ""}
				onCancel={() => {
					const leave = nameDialog?.leaveOnCancel;
					setNameDialog(null);
					if (leave) router.push("/games/moose-game");
				}}
				onSubmit={(name) => {
					setNameDialog(null);
					updateName({ body: { moose_game_name: name } });
				}}
			/>
		</>
	);
}

function NicknameDialog({
	open,
	initialName,
	onCancel,
	onSubmit,
}: {
	open: boolean;
	initialName: string;
	onCancel: () => void;
	onSubmit: (name: string) => void;
}) {
	const { t } = useTranslation("main");
	const [name, setName] = useState(initialName);

	useEffect(() => {
		if (open) setName(initialName);
	}, [open, initialName]);

	// An empty name is not accepted: the dialog stays open
	const submit = () => {
		if (name.length > 0) onSubmit(name);
	};

	return (
		<Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="text-2xl">
						{t("games.moose_game.nickname_title")}
					</DialogTitle>
					<DialogDescription className="sr-only">
						{t("games.moose_game.nickname_placeholder")}
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						submit();
					}}
				>
					<Input
						autoFocus
						value={name}
						onChange={(event) => setName(event.target.value)}
						placeholder={t("games.moose_game.nickname_placeholder")}
						className="text-xl"
					/>
				</form>
				<DialogFooter>
					<Button variant="outline" onClick={onCancel}>
						{t("games.moose_game.cancel")}
					</Button>
					<Button onClick={submit}>{t("games.moose_game.enter")}</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
