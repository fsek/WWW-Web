import {
	FLYING_OBSTACLE_HEIGHT,
	type ObstacleDef,
	type Sprite,
	WALL_GUARD_SECONDS,
	groundSprite,
	mooseFallSprite,
	mooseJumpSprite,
	mooseRunSprites,
	obstacleDefs,
	pickupSprite,
} from "./theme";

export const FLOOR_Y = 0;
export const SCORE_PER_SECOND = 50;
const OBSTACLE_COUNT = 3;
const MIN_OBSTACLE_DISTANCE = 4;
const MAX_OBSTACLE_DISTANCE = 14;
const MIN_SANDWICH_DISTANCE = 14;
const MAX_SANDWICH_DISTANCE = 30;
const START_GAME_SPEED = 4;
const MAX_GAME_SPEED = 11;
const SECONDS_TO_REACH_MAX_APPROX = 60;
const GROUND_WIDTH = 10;
/** How many mooses (24 art pixels) fit across the screen */
export const GAME_VIEWPORT_WIDTH = 10;
/** Art pixels per world unit */
const UNIT = 24;
/** Max alpha of the sandwich bonus popup; it fades by 1 per (60 fps) frame */
export const BONUS_POPUP_MAX = 127;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Dart's % always returns a non-negative result for a positive divisor */
const mod = (a: number, n: number) => ((a % n) + n) % n;

interface Rect {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

function overlaps(a: Rect, b: Rect) {
	if (a.right <= b.left || b.right <= a.left) return false;
	if (a.bottom <= b.top || b.bottom <= a.top) return false;
	return true;
}

abstract class GameObject {
	x: number;
	y: number;
	abstract sprite: Sprite;

	constructor(x: number, y: number) {
		this.x = x;
		this.y = y;
	}
}

class Ground extends GameObject {
	sprite = groundSprite;
}

class Sandwich extends GameObject {
	sprite = pickupSprite;
}

enum MooseState {
	running = 0,
	jumping = 1,
	falling = 2,
}

class Moose extends GameObject {
	sprite: Sprite = mooseRunSprites[0];
	yVelocity = 0;
	readonly gravity = 38;
	readonly lowGrav = 5;
	yGrav = this.lowGrav;
	coyoteJump = 0;
	state = MooseState.running;
	runFrame = 0;
	runTimer = 0;
	gameSpeed = 0;

	constructor(
		x: number,
		readonly floorY: number,
	) {
		super(x, floorY);
	}

	update(deltaTime: number) {
		this.y += this.yVelocity * deltaTime;
		if (this.y - this.floorY <= 0) {
			this.y = this.floorY;
			this.yVelocity = 0;
			this.yGrav = this.lowGrav;
			this.state = MooseState.running;

			// Animate the running moose
			this.runTimer += 2.7 * this.gameSpeed * deltaTime;
			if (this.runTimer >= 1.0) {
				this.runTimer -= 1.0;
				this.runFrame = (this.runFrame + 1) % 4;
				this.sprite = mooseRunSprites[this.runFrame];
			}
		} else {
			if (this.state === MooseState.jumping) {
				// At the peak of the jump, gravity is lowered to create a more floaty, controlled jump.
				this.yGrav = lerp(
					this.gravity,
					this.lowGrav,
					1.0 / (1.0 + 0.5 * this.yVelocity * this.yVelocity),
				);
			}
			this.yVelocity -= this.yGrav * deltaTime;
			// Switch to falling animation when the moose has enough downwards velocity
			if (this.yVelocity <= -3) {
				this.sprite = mooseFallSprite;
			}
		}
		// Coyote time allows the player to jump even if they tap up to 0.1 seconds before landing.
		// The actual jump begins the moment the moose hits the ground.
		this.coyoteJump -= deltaTime;
		if (this.coyoteJump > 0.0) {
			this.jump();
		}
	}

	/** Triggered when the player presses */
	triggerJump() {
		if (this.yVelocity <= 0) {
			this.coyoteJump = 0.1;
		}
	}

	jump() {
		if (
			this.state !== MooseState.jumping &&
			this.state !== MooseState.falling
		) {
			this.state = MooseState.jumping;
			this.yVelocity = 10;
			this.sprite = mooseJumpSprite;
		}
	}

	/** When the player releases, the moose should have a lower and less floaty jump */
	triggerFall() {
		if (this.state === MooseState.jumping) {
			this.state = MooseState.falling;
			this.yGrav = this.gravity;
			if (this.yVelocity >= 0) {
				this.yVelocity *= 0.65;
			}
		}
	}

	reset() {
		this.yVelocity = 0;
		this.state = MooseState.running;
		this.y = this.floorY;
	}
}

class Obstacle extends GameObject {
	sprite: Sprite = obstacleDefs[0].sprite;
	movementSpeed = 0;
	flying = false;

	constructor(
		x: number,
		readonly floorY: number,
	) {
		super(x, floorY);
		this.randomize();
	}

	randomize() {
		let totalWeight = 0;
		const thresholds: number[] = [];
		for (const def of obstacleDefs) {
			totalWeight += def.spawnWeight;
			thresholds.push(totalWeight);
		}
		const choice = totalWeight * Math.random();
		let def: ObstacleDef = obstacleDefs[0];
		for (let i = 0; i < obstacleDefs.length; i++) {
			if (choice < thresholds[i]) {
				def = obstacleDefs[i];
				break;
			}
		}
		this.sprite = def.sprite;
		this.flying = def.flying;
		// Flying obstacles hover just above the running moose
		this.y = def.flying ? FLYING_OBSTACLE_HEIGHT : this.floorY;
		this.movementSpeed = lerp(def.minSpeed, def.maxSpeed, Math.random());
	}
}

export interface Size {
	width: number;
	height: number;
}

/** Game state and logic of Moose Game, independent of any rendering framework */
export class MooseGameEngine {
	score = 0;
	gameSpeed = 0;
	lastSandwichBonus = 0;
	sandwichBonusPopupFadeout = 0;

	readonly moose = new Moose(-4, FLOOR_Y);
	obstacles: Obstacle[] = [];
	private leftmostObstacleIdx = 0;
	ground1 = new Ground(0, 0);
	ground2 = new Ground(0, 0);
	sandwich = new Sandwich(0, 1);
	private sandwichOffset = 0;

	constructor() {
		this.initialize();
	}

	initialize() {
		this.gameSpeed = START_GAME_SPEED;
		this.obstacles = [new Obstacle(GAME_VIEWPORT_WIDTH, FLOOR_Y)];
		let previousPos = GAME_VIEWPORT_WIDTH;
		for (let i = 1; i < OBSTACLE_COUNT; i++) {
			previousPos +=
				Math.random() * (MAX_OBSTACLE_DISTANCE - MIN_OBSTACLE_DISTANCE) +
				MIN_OBSTACLE_DISTANCE;
			this.obstacles.push(new Obstacle(previousPos, FLOOR_Y));
			this.separateFromWall(this.obstacles[this.obstacles.length - 1]);
		}
		this.leftmostObstacleIdx = 0;
		this.sandwich = new Sandwich(0.0, 1.0);
		this.updateSandwich();

		this.ground1 = new Ground(-GROUND_WIDTH / 2, FLOOR_Y - 1 / 2);
		this.ground2 = new Ground(GROUND_WIDTH / 2, FLOOR_Y - 1 / 2);
	}

	restart() {
		this.moose.reset();
		this.score = 0;
		this.sandwichBonusPopupFadeout = 0;
		this.initialize();
	}

	static worldScale(size: Size) {
		return size.width / (GAME_VIEWPORT_WIDTH * UNIT);
	}

	/**
	 * Advances the game.
	 * @returns false if the moose collided with an obstacle (game over)
	 */
	update(deltaTime: number, size: Size): boolean {
		const totalElapsedTime = this.score / SCORE_PER_SECOND;
		this.gameSpeed =
			(1 /
				(1 + Math.exp((-totalElapsedTime * 4) / SECONDS_TO_REACH_MAX_APPROX))) *
				(MAX_GAME_SPEED + START_GAME_SPEED) -
			START_GAME_SPEED;

		this.moose.gameSpeed = this.gameSpeed;
		this.moose.update(deltaTime);

		this.ground1.x -= this.gameSpeed * deltaTime;
		this.ground2.x -= this.gameSpeed * deltaTime;
		if (this.ground1.x < -GROUND_WIDTH) {
			this.ground1.x = this.ground2.x + GROUND_WIDTH;
		}
		if (this.ground2.x < -GROUND_WIDTH) {
			this.ground2.x = this.ground1.x + GROUND_WIDTH;
		}

		const mooseRect = this.cameraRect(size, this.moose, 0.45);
		for (const obst of this.obstacles) {
			obst.x -= (this.gameSpeed + obst.movementSpeed) * deltaTime;
			if (overlaps(mooseRect, this.cameraRect(size, obst, 0.45))) {
				return false;
			}

			if (obst.x < -GAME_VIEWPORT_WIDTH) {
				obst.x = Math.max(
					GAME_VIEWPORT_WIDTH,
					this.obstacles[mod(this.leftmostObstacleIdx - 1, OBSTACLE_COUNT)].x +
						Math.random() * (MAX_OBSTACLE_DISTANCE - MIN_OBSTACLE_DISTANCE) +
						MIN_OBSTACLE_DISTANCE,
				);
				obst.randomize();
				this.separateFromWall(obst);
				this.leftmostObstacleIdx =
					(this.leftmostObstacleIdx + 1) % OBSTACLE_COUNT;
			}
		}

		// The sandwich moves a bit slower (because why not)
		this.sandwichBonusPopupFadeout = Math.max(
			0,
			this.sandwichBonusPopupFadeout - 60 * deltaTime,
		);
		this.sandwich.x -= this.gameSpeed * deltaTime * 0.3;
		this.sandwich.y =
			1.0 + 1.0 * (Math.sin(1.2 * this.sandwich.x + this.sandwichOffset) + 1.0);
		if (overlaps(mooseRect, this.cameraRect(size, this.sandwich, 0.55))) {
			this.lastSandwichBonus = this.score * 0.05;
			this.score *= 1.05;
			this.sandwichBonusPopupFadeout = BONUS_POPUP_MAX;
			this.updateSandwich();
		}
		if (this.sandwich.x < -GAME_VIEWPORT_WIDTH) {
			this.updateSandwich();
		}

		this.score += deltaTime * SCORE_PER_SECOND;
		return true;
	}

	/** Seconds until an obstacle reaches the moose */
	private timeToMoose(obst: Obstacle): number | null {
		const closingSpeed = this.gameSpeed + obst.movementSpeed;
		if (closingSpeed <= 0) return null;
		return (obst.x - this.moose.x) / closingSpeed;
	}

	/**
	 * Called for each new obstacle. Checks if it could form a wall with another
	 * obstacle which is impossible to both jump over (regular obstacle) and run
	 * under (ufo). If so, push it out of the way.
	 */
	private separateFromWall(obst: Obstacle) {
		const closingSpeed = this.gameSpeed + obst.movementSpeed;
		if (closingSpeed <= 0) return;
		for (let pass = 0; pass < 4; pass++) {
			let moved = false;
			for (const other of this.obstacles) {
				if (other === obst || other.flying === obst.flying) continue;
				const arrival = this.timeToMoose(obst);
				const otherArrival = this.timeToMoose(other);
				if (arrival === null || otherArrival === null) continue; // Already passed
				if (Math.abs(arrival - otherArrival) >= WALL_GUARD_SECONDS) continue;
				obst.x =
					this.moose.x + (otherArrival + WALL_GUARD_SECONDS) * closingSpeed;
				moved = true;
			}
			if (!moved) break;
		}

		// We don't want overlapping obstacles, so pop it off the left edge.
		// update() recycles anything past there, giving it a fresh position and type.
		for (const other of this.obstacles) {
			if (other === obst || other.flying !== obst.flying) continue;
			if (Math.abs(other.x - obst.x) < MIN_OBSTACLE_DISTANCE) {
				obst.x = -GAME_VIEWPORT_WIDTH - 1;
			}
		}
	}

	private updateSandwich() {
		this.sandwich.x +=
			Math.random() * (MAX_SANDWICH_DISTANCE - MIN_SANDWICH_DISTANCE) +
			MIN_SANDWICH_DISTANCE;
		this.sandwichOffset = Math.random() * 2.0 * Math.PI;
	}

	cameraRect(size: Size, obj: GameObject, deflation: number): Rect {
		const worldScale = MooseGameEngine.worldScale(size);
		const cx = size.width / 2 + obj.x * worldScale * UNIT;
		// Screen y grows downwards, so a positive nudge is added here.
		const cy =
			size.height / 2 -
			obj.y * worldScale * UNIT +
			obj.sprite.yOffset * worldScale;
		const w = obj.sprite.width * worldScale * deflation;
		const h = obj.sprite.height * worldScale * deflation;
		return {
			left: cx - w / 2,
			top: cy - h / 2,
			right: cx + w / 2,
			bottom: cy + h / 2,
		};
	}

	/** Draws the game. `images` maps sprite sources to loaded images. */
	render(
		ctx: CanvasRenderingContext2D,
		size: Size,
		images: Map<string, HTMLImageElement>,
	) {
		const worldScale = MooseGameEngine.worldScale(size);
		ctx.clearRect(0, 0, size.width, size.height);
		ctx.imageSmoothingEnabled = false;

		const draw = (obj: GameObject) => {
			const image = images.get(obj.sprite.src);
			if (!image?.complete || image.naturalWidth === 0) return;
			const rect = this.cameraRect(size, obj, 1.0);
			const boxW = rect.right - rect.left;
			const boxH = rect.bottom - rect.top;
			// The image is drawn at its native size times worldScale, scaled down to fit its box
			let w = image.naturalWidth * worldScale;
			let h = image.naturalHeight * worldScale;
			const fit = Math.min(1, boxW / w, boxH / h);
			w *= fit;
			h *= fit;
			ctx.drawImage(
				image,
				rect.left + (boxW - w) / 2,
				rect.top + (boxH - h) / 2,
				w,
				h,
			);
		};

		draw(this.moose);
		for (const obstacle of this.obstacles) draw(obstacle);
		draw(this.ground1);
		draw(this.ground2);
		draw(this.sandwich);
	}

	triggerJump() {
		this.moose.triggerJump();
	}

	triggerFall() {
		this.moose.triggerFall();
	}
}
