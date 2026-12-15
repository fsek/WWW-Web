"use client";

import { useEffect, useRef } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { preload } from "react-dom";
import {
	getMeOptions,
	gameUpdateMouseGameScoreMutation,
	updateSelfMutation,
	gameGetAllScoresOptions,
	mooseGetAllLevelsOptions,
	mooseSubmitSolutionMutation,
} from "@/api/@tanstack/react-query.gen";
import { LoadingErrorCard } from "@/components/LoadingErrorCard";

interface MooseGameBridge {
	getMe: () => Promise<string>;
	updateMooseGameScore: (newScore: number) => Promise<void>;
	updateMooseGameName: (newName: string) => Promise<void>;
	getAllScores: () => Promise<string>;
}

interface EncloseMooseBridge {
	getAllLevels: () => Promise<string>;
	submitSolution: (levelId: number, solution: Array<number>) => Promise<string>;
}

declare global {
	interface Window {
		mooseGameBridge?: MooseGameBridge;
		encloseMooseBridge?: EncloseMooseBridge;
	}
}

export function FlutterGameHost() {
	const hostRef = useRef<HTMLDivElement | null>(null);
	const initializedRef = useRef(false);
	const queryClient = useQueryClient();

	const {
		data: userData,
		error: userError,
		isLoading: userIsLoading,
	} = useQuery({
		...getMeOptions(),
	});

	const isMember = userData?.is_member ?? false;

	if (userIsLoading || isMember) {
		preload("/flutter-games/flutter_bootstrap.js", {
			as: "script",
		});
	}

	const { mutateAsync: updateScore } = useMutation(
		gameUpdateMouseGameScoreMutation(),
	);
	const { mutateAsync: updateName } = useMutation(updateSelfMutation());

	const { mutateAsync: submitSolution } = useMutation(
		mooseSubmitSolutionMutation(),
	);

	useEffect(() => {
		if (userIsLoading || userError || !isMember) return;

		const container = hostRef.current;
		if (!container || initializedRef.current) return;
		initializedRef.current = true;

		const existingScript = document.querySelector<HTMLScriptElement>(
			"script[data-flutter-bootstrap='true']",
		);
		if (existingScript) return;

		window.mooseGameBridge = {
			getMe: async () => {
				try {
					const data = await queryClient.fetchQuery(getMeOptions());
					return JSON.stringify(data);
				} catch (e) {
					if (e instanceof Error) {
						return e.message;
					}

					return "";
				}
			},
			updateMooseGameScore: async (newScore: number) => {
				await updateScore({
					path: {
						score: newScore,
					},
				});
			},
			updateMooseGameName: async (newName: string) => {
				await updateName({
					body: {
						moose_game_name: newName,
					},
				});
			},
			getAllScores: async () => {
				try {
					const data = await queryClient.fetchQuery(gameGetAllScoresOptions());
					return JSON.stringify(data);
				} catch (e) {
					if (e instanceof Error) {
						return e.message;
					}

					return "";
				}
			},
		};

		window.encloseMooseBridge = {
			getAllLevels: async () => {
				try {
					const data = await queryClient.fetchQuery(mooseGetAllLevelsOptions());
					return JSON.stringify(data);
				} catch (e) {
					if (e instanceof Error) {
						return e.message;
					}

					return "";
				}
			},
			submitSolution: async (levelId: number, solution: Array<number>) => {
				try {
					const data = await submitSolution({
						body: {
							player_solution: solution,
						},
						path: {
							level_id: levelId,
						},
					});

					return JSON.stringify(data);
				} catch (e) {
					if (e instanceof Error) {
						return e.message;
					}

					return "";
				}
			},
		};

		const script = document.createElement("script");
		script.src = "/flutter-games/flutter_bootstrap.js";
		script.async = true;
		script.dataset.flutterBootstrap = "true";
		document.body.appendChild(script);
	}, [
		userIsLoading,
		userError,
		isMember,
		queryClient,
		updateScore,
		updateName,
		submitSolution,
	]);

	if (userIsLoading) return <LoadingErrorCard />;
	if (userError) return <LoadingErrorCard error={userError} />;
	if (userData == null) return <LoadingErrorCard error="Error fetching user" />;
	if (!userData.is_member) return <LoadingErrorCard error="Not a member" />;

	return (
		<div
			ref={hostRef}
			id="flutter-game-host"
			style={{
				width: "calc(100vw - 2rem)", // full width - padding
				height: "calc(100vh - 80px - 2rem)", // full height - header - padding
				position: "relative",
			}}
		/>
	);
}
