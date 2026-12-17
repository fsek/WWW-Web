"use client";

import {
	gameGetAllScoresQueryKey,
	gameUpdateMouseGameScoreMutation,
	getMeOptions,
	getMeQueryKey,
} from "@/api/@tanstack/react-query.gen";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trophy, Volume2, VolumeX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppBarIconButton, GameAppBar } from "../common/GameAppBar";
import { MooseGameEngine, type Size } from "./engine";
import { ALL_GAME_SPRITES, BACKGROUND_COLOR, MOOSE_GAME_AUDIO } from "./theme";

/**
 * The game is designed for a viewport width of 10 mooses. On wide screens the
 * game area is limited in width so that everything (the ground and the highest
 * pickups) stays on screen.
 */
const MAX_ASPECT_RATIO = 1.4;
/** Avoid huge simulation steps after a hitch */
const MAX_DELTA_TIME = 0.1;

export function MooseGame() {
	const { t } = useTranslation("main");
	const router = useRouter();
	const queryClient = useQueryClient();

	const engineRef = useRef<MooseGameEngine | null>(null);
	if (engineRef.current === null) engineRef.current = new MooseGameEngine();

	const areaRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const scoreRef = useRef<HTMLDivElement>(null);
	const bonusRef = useRef<HTMLDivElement>(null);
	const sizeRef = useRef<Size>({ width: 0, height: 0 });
	const imagesRef = useRef(new Map<string, HTMLImageElement>());
	const frameRef = useRef<number | null>(null);
	const lastTimeRef = useRef(0);
	const soundtrackRef = useRef<HTMLAudioElement | null>(null);
	const sfxRef = useRef<HTMLAudioElement | null>(null);

	const [isDead, setIsDead] = useState(true);
	const isDeadRef = useRef(true);
	const [newHighscore, setNewHighscore] = useState(false);
	const [highscore, setHighscore] = useState(0);
	const highscoreRef = useRef(0);
	const [musicOn, setMusicOn] = useState(false);
	const [canvasWidth, setCanvasWidth] = useState(0);

	const { data: me } = useQuery(getMeOptions());
	useEffect(() => {
		if (me && me.moose_game_score > highscoreRef.current) {
			highscoreRef.current = me.moose_game_score;
			setHighscore(me.moose_game_score);
		}
	}, [me]);

	const { mutate: updateScore } = useMutation({
		...gameUpdateMouseGameScoreMutation(),
		onSettled: () => {
			queryClient.invalidateQueries({ queryKey: gameGetAllScoresQueryKey() });
			queryClient.invalidateQueries({ queryKey: getMeQueryKey() });
		},
	});

	/** Draws the current state and the HUD texts that change every frame */
	const draw = useCallback(() => {
		const engine = engineRef.current;
		const canvas = canvasRef.current;
		const ctx = canvas?.getContext("2d");
		if (!engine || !canvas || !ctx) return;
		const dpr = window.devicePixelRatio || 1;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		engine.render(ctx, sizeRef.current, imagesRef.current);

		if (scoreRef.current) {
			scoreRef.current.textContent = Math.trunc(engine.score).toString();
		}
		if (bonusRef.current) {
			bonusRef.current.textContent = `+${Math.trunc(engine.lastSandwichBonus)}`;
			bonusRef.current.style.opacity = (
				Math.floor(engine.sandwichBonusPopupFadeout) / 255
			).toString();
		}
	}, []);

	const playSoundtrack = useCallback(() => {
		const soundtrack = soundtrackRef.current;
		if (soundtrack?.paused) {
			soundtrack.currentTime = 0;
			soundtrack.play().catch(() => {});
		}
	}, []);

	const gameOver = useCallback(() => {
		const engine = engineRef.current;
		if (!engine || isDeadRef.current) return;

		if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
		frameRef.current = null;

		soundtrackRef.current?.pause();
		const sfx = sfxRef.current;
		if (sfx) {
			sfx.currentTime = 0;
			sfx.play().catch(() => {});
		}

		engine.sandwichBonusPopupFadeout = 0;
		isDeadRef.current = true;
		setIsDead(true);
		draw();

		if (engine.score > highscoreRef.current) {
			highscoreRef.current = engine.score;
			setHighscore(engine.score);
			setNewHighscore(true);
			updateScore({ path: { score: Math.trunc(engine.score) } });
		}
	}, [draw, updateScore]);

	const loop = useCallback(
		(time: number) => {
			const engine = engineRef.current;
			if (!engine || isDeadRef.current) return;
			const deltaTime = Math.min(
				MAX_DELTA_TIME,
				Math.max(0, (time - lastTimeRef.current) / 1000),
			);
			lastTimeRef.current = time;

			if (!engine.update(deltaTime, sizeRef.current)) {
				gameOver();
				return;
			}
			draw();
			frameRef.current = requestAnimationFrame(loop);
		},
		[draw, gameOver],
	);

	const restart = useCallback(() => {
		const engine = engineRef.current;
		if (!engine) return;
		// Only restart with an internet connection, so the highscore can be saved
		if (!navigator.onLine) return;

		engine.restart();
		isDeadRef.current = false;
		setIsDead(false);
		setNewHighscore(false);
		playSoundtrack();

		lastTimeRef.current = performance.now();
		if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
		frameRef.current = requestAnimationFrame(loop);
	}, [loop, playSoundtrack]);

	// Images
	useEffect(() => {
		const images = imagesRef.current;
		for (const sprite of ALL_GAME_SPRITES) {
			if (images.has(sprite.src)) continue;
			const image = new Image();
			image.src = sprite.src;
			image.onload = () => {
				if (isDeadRef.current) draw();
			};
			images.set(sprite.src, image);
		}
	}, [draw]);

	// Audio
	useEffect(() => {
		const soundtrack = new Audio(MOOSE_GAME_AUDIO.soundtrack);
		soundtrack.loop = true;
		soundtrack.muted = true;
		soundtrackRef.current = soundtrack;
		sfxRef.current = new Audio(MOOSE_GAME_AUDIO.gameOver);
		// The (muted) soundtrack starts right away, like in the app. Browsers may block this.
		playSoundtrack();

		return () => {
			soundtrack.pause();
			sfxRef.current?.pause();
			soundtrackRef.current = null;
			sfxRef.current = null;
		};
	}, [playSoundtrack]);

	useEffect(() => {
		if (soundtrackRef.current) soundtrackRef.current.muted = !musicOn;
	}, [musicOn]);

	// Size of the game area
	useEffect(() => {
		const area = areaRef.current;
		const canvas = canvasRef.current;
		if (!area || !canvas) return;

		const resize = () => {
			const height = area.clientHeight;
			const width = Math.min(area.clientWidth, height * MAX_ASPECT_RATIO);
			sizeRef.current = { width, height };
			const dpr = window.devicePixelRatio || 1;
			canvas.width = Math.round(width * dpr);
			canvas.height = Math.round(height * dpr);
			setCanvasWidth(width);
			draw();
		};
		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(area);
		return () => observer.disconnect();
	}, [draw]);

	// The game ends if the page is hidden or loses focus
	useEffect(() => {
		const onHide = () => {
			if (document.hidden) gameOver();
		};
		document.addEventListener("visibilitychange", onHide);
		window.addEventListener("blur", gameOver);
		return () => {
			document.removeEventListener("visibilitychange", onHide);
			window.removeEventListener("blur", gameOver);
		};
	}, [gameOver]);

	// Keyboard controls
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.code !== "Space") return;
			event.preventDefault();
			if (event.repeat) return;
			if (isDeadRef.current) restart();
			else engineRef.current?.triggerJump();
		};
		const onKeyUp = (event: KeyboardEvent) => {
			if (event.code !== "Space") return;
			event.preventDefault();
			if (!isDeadRef.current) engineRef.current?.triggerFall();
		};
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
		};
	}, [restart]);

	// Stop the loop when leaving the page
	useEffect(
		() => () => {
			if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
		},
		[],
	);

	const openHighscores = () => {
		gameOver();
		router.push("/games/moose-game/highscore");
	};

	const textStyle =
		"font-nf-pixels pointer-events-none absolute inset-x-0 text-center text-white leading-none";

	return (
		<>
			<GameAppBar
				backHref="/games"
				title={t("games.moose_game.title")}
				actions={
					<>
						<AppBarIconButton
							label={t("games.moose_game.mute")}
							onClick={() => setMusicOn((on) => !on)}
						>
							{musicOn ? (
								<Volume2 className="size-6" />
							) : (
								<VolumeX className="size-6" />
							)}
						</AppBarIconButton>
						<AppBarIconButton
							label={t("games.moose_game.highscores")}
							onClick={openHighscores}
						>
							<Trophy className="size-6" />
						</AppBarIconButton>
					</>
				}
			/>

			<div
				ref={areaRef}
				className="relative min-h-0 flex-1 touch-none select-none overflow-hidden"
				style={{ backgroundColor: BACKGROUND_COLOR }}
				onPointerDown={(event) => {
					if (event.button !== 0) return;
					if (isDeadRef.current) restart();
					else engineRef.current?.triggerJump();
				}}
				onPointerUp={() => {
					if (!isDeadRef.current) engineRef.current?.triggerFall();
				}}
				onContextMenu={(event) => event.preventDefault()}
			>
				<canvas
					ref={canvasRef}
					className="absolute top-0 left-1/2 h-full -translate-x-1/2"
					style={{ width: canvasWidth }}
				/>

				{/* Positions relative to the center, as in the app */}
				<div className={textStyle} style={{ top: "calc(50% - 230px)" }}>
					<span className="-translate-y-1/2 inline-block text-[40px]">
						{t("games.moose_game.score_label")}: {Math.trunc(highscore)}
					</span>
				</div>
				<div className={textStyle} style={{ top: "calc(50% - 185px)" }}>
					<div ref={scoreRef} className="-translate-y-1/2 text-[60px]">
						0
					</div>
				</div>
				<div className={textStyle} style={{ top: "calc(50% - 135px)" }}>
					<div
						ref={bonusRef}
						className="-translate-y-1/2 text-[50px]"
						style={{ opacity: 0 }}
					/>
				</div>
				{isDead && newHighscore && (
					<div className={textStyle} style={{ top: "calc(50% - 100px)" }}>
						<div className="-translate-y-1/2 text-[50px]">
							{t("games.moose_game.new_highscore")}
						</div>
					</div>
				)}
				{isDead && (
					<div className={textStyle} style={{ top: "50%" }}>
						<div className="-translate-y-1/2 text-[40px]">
							{t("games.moose_game.touch_to_try_again")}
						</div>
					</div>
				)}
			</div>
		</>
	);
}
