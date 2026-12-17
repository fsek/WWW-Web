/** Simple toggle to switch between space and regular theme. */
export const SPACE_THEME = true;

const DIR = "/games/moose-game/img/";

export interface Sprite {
	src: string;
	/** Size in art pixels. Fractional sizes allow graphics to line up exactly on a pixel level */
	width: number;
	height: number;
	/** Nudge the sprite (in art pixels). Positive is down. */
	yOffset: number;
}

export interface ObstacleDef {
	sprite: Sprite;
	spawnWeight: number;
	minSpeed: number;
	maxSpeed: number;
	flying: boolean;
}

function sprite(
	src: string,
	width: number,
	height: number,
	yOffset = 0,
): Sprite {
	return { src, width, height, yOffset };
}

function obstacle(
	s: Sprite,
	spawnWeight = 1.0,
	minSpeed = 0.0,
	maxSpeed = 0.0,
	flying = false,
): ObstacleDef {
	return { sprite: s, spawnWeight, minSpeed, maxSpeed, flying };
}

/** The original only ever used the dark variants of the regular theme sprites */
const themed = (_light: string, dark: string) => dark;

/** Background color of the game area */
export const BACKGROUND_COLOR = SPACE_THEME ? "rgb(55, 44, 117)" : undefined;

/**
 * How high above the ground the flying obstacles (the UFOs) hover.
 * Very specific number to give a tiny window for a jump to pass over the UFO.
 */
export const FLYING_OBSTACLE_HEIGHT = 1.89;

/**
 * Wall guard protects against a stack of a ground obstacle and a flying obstacle.
 * This is the smallest arrival time difference between the two which is allowed.
 */
export const WALL_GUARD_SECONDS = 0.4;

/**
 * Native pixel size of each space moose frame. These have to match the actual PNGs.
 * The frames have different sizes, so they are scaled so that the moose
 * doesn't shrink or grow between frames.
 */
const SPACE_MOOSE_FRAMES: Record<string, [number, number]> = {
	hilbert_space_run_1: [27, 25],
	hilbert_space_run_2: [27, 24],
	hilbert_space_run_3: [27, 24],
	hilbert_space_run_4: [27, 25],
	hilbert_space_jump: [28, 32],
	hilbert_space_fall: [27, 23],
};
const MOOSE_FRAME_SCALE = 24 / 27; // the run frames are 27px wide
/** Nudge in pixelart pixels, centers the moose head and body when jumping */
const SPACE_MOOSE_NUDGE: Record<string, number> = { hilbert_space_jump: 2 };

function spaceMoose(name: string): Sprite {
	const [w, h] = SPACE_MOOSE_FRAMES[name];
	return sprite(
		`${DIR}${name}.png`,
		w * MOOSE_FRAME_SCALE,
		h * MOOSE_FRAME_SCALE,
		(SPACE_MOOSE_NUDGE[name] ?? 0) * MOOSE_FRAME_SCALE,
	);
}

export const MOOSE_GAME_THUMBNAIL = SPACE_THEME
	? `${DIR}space_logo.png`
	: `${DIR}logo.png`;

/** 4 frames, from 1..4 */
export const mooseRunSprites: Sprite[] = [1, 2, 3, 4].map((frame) =>
	SPACE_THEME
		? spaceMoose(`hilbert_space_run_${frame}`)
		: sprite(
				themed(
					`${DIR}hilbert_pixel_run_${frame}.png`,
					`${DIR}hilbert_pixel_run_${frame}_d.png`,
				),
				24,
				24,
			),
);

export const mooseJumpSprite = SPACE_THEME
	? spaceMoose("hilbert_space_jump")
	: sprite(
			themed(`${DIR}hilbert_pixel_jump.png`, `${DIR}hilbert_pixel_jump_d.png`),
			24,
			24,
		);

export const mooseFallSprite = SPACE_THEME
	? spaceMoose("hilbert_space_fall")
	: sprite(
			themed(`${DIR}hilbert_pixel_fall.png`, `${DIR}hilbert_pixel_fall_d.png`),
			24,
			24,
		);

export const pickupSprite = SPACE_THEME
	? sprite(`${DIR}o2_bottle.png`, 10, 24)
	: sprite(
			themed(`${DIR}hilbert_sandwich.png`, `${DIR}hilbert_sandwich_d.png`),
			24,
			24,
		);

export const groundSprite = SPACE_THEME
	? sprite(`${DIR}ground_d.png`, 240, 48)
	: sprite(themed(`${DIR}ground.png`, `${DIR}ground_d.png`), 240, 48);

export const obstacleDefs: ObstacleDef[] = SPACE_THEME
	? [
			obstacle(sprite(`${DIR}galaxy.png`, 19, 18, 2), 1.0),
			obstacle(sprite(`${DIR}rocket.png`, 21, 24), 1.0),
			obstacle(sprite(`${DIR}antenna.png`, 24, 24), 1.0),
			obstacle(sprite(`${DIR}alien_voi_l.png`, 15, 24), 0.4, 1.0, 2.0),
			obstacle(sprite(`${DIR}alien_voi_r.png`, 15, 24), 0.2, -1.0, -2.0),
			obstacle(sprite(`${DIR}ufo_l.png`, 24, 24), 0.2, 2.0, 4.0, true),
			obstacle(sprite(`${DIR}ufo_r.png`, 24, 24), 0.1, -2.0, -4.0, true),
		]
	: [
			obstacle(
				sprite(themed(`${DIR}kiosk.png`, `${DIR}kiosk_d.png`), 24, 24),
				1.0,
			),
			obstacle(
				sprite(themed(`${DIR}v_nails.png`, `${DIR}v_nails_d.png`), 24, 24),
				1.0,
			),
			obstacle(
				sprite(themed(`${DIR}f_rubik_2.png`, `${DIR}f_rubik_2_d.png`), 24, 24),
				1.0,
			),
			obstacle(
				sprite(themed(`${DIR}bike_l.png`, `${DIR}bike_l_d.png`), 24, 24),
				0.4,
				1.0,
				2.0,
			),
			obstacle(
				sprite(themed(`${DIR}bike_r.png`, `${DIR}bike_r_d.png`), 24, 24),
				0.2,
				-1.0,
				-2.0,
			),
			obstacle(
				sprite(themed(`${DIR}scooter_l.png`, `${DIR}scooter_l_d.png`), 24, 24),
				0.4,
				1.0,
				2.0,
			),
			obstacle(
				sprite(themed(`${DIR}scooter_r.png`, `${DIR}scooter_r_d.png`), 24, 24),
				0.2,
				-1.0,
				-2.0,
			),
		];

/** Every image the game can draw, for preloading */
export const ALL_GAME_SPRITES: Sprite[] = [
	...mooseRunSprites,
	mooseJumpSprite,
	mooseFallSprite,
	pickupSprite,
	groundSprite,
	...obstacleDefs.map((def) => def.sprite),
];

export const MOOSE_GAME_AUDIO = {
	soundtrack: "/games/moose-game/audio/moosegame.mp3",
	gameOver: "/games/moose-game/audio/gameoverfart.mp3",
};
