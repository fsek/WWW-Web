import { idleValueAt } from "../common/IdleClock";
import {
	type ArrowStyle,
	applyColorMatrix,
	buildArrowPath,
	drawArrow,
	hueRotationMatrix,
} from "./arrow";
import {
	animationWheatFrames,
	beeAnimationFrames,
	cornerIdleWaterFrames,
	fruitAnimationFrames,
	getAllFrames,
	grassIdleFrames,
	idleWheatFrames,
	portalIdleFrames,
	seededRandom,
	stateIdleFrames,
	wallAnimationFrames,
	wallIdleFrames,
	waterIdleFrames,
} from "./assets";
import {
	CellType,
	type Direction,
	type EncloseGrid,
	type Tile,
	type TileSnapshot,
} from "./grid";
import {
	type AnimationParams,
	SpriteAnimation,
	easeInOut,
	pickFrame,
} from "./spriteAnimation";

const WHEAT_FRAME_MS = 40;
const BONUS_FRAME_MS = 100;
const ARROW_DURATION_MS = 500;
const BORDER_COLOR = "rgb(36, 124, 42)";
const PORTAL_LINE_COLOR: [number, number, number] = [74, 187, 234];
/** Index of each diagonal neighbor and the two directions it is composed of, in quarter turns */
const NEIGHBOR_INDEX_CORNERS: [number, number, number][] = [
	[4, 0, 1],
	[5, 2, 1],
	[7, 2, 3],
	[6, 0, 3],
];

const imageCache = new Map<string, HTMLImageElement>();

function getImage(src: string) {
	let image = imageCache.get(src);
	if (!image) {
		image = new Image();
		image.src = src;
		imageCache.set(src, image);
	}
	return image;
}

export function preloadAllFrames() {
	for (const frame of getAllFrames()) getImage(frame);
}

function isLoaded(image: HTMLImageElement) {
	return image.complete && image.naturalWidth > 0;
}

/** Hue rotated copies of the portal sprites */
const hueCache = new Map<string, HTMLCanvasElement>();

function getHueRotated(src: string, hue: number): CanvasImageSource | null {
	const image = getImage(src);
	if (!isLoaded(image)) return null;
	const key = `${hue.toFixed(3)}|${src}`;
	let canvas = hueCache.get(key);
	if (!canvas) {
		canvas = document.createElement("canvas");
		canvas.width = image.naturalWidth;
		canvas.height = image.naturalHeight;
		const ctx = canvas.getContext("2d");
		if (!ctx) return image;
		ctx.drawImage(image, 0, 0);
		const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
		const matrix = hueRotationMatrix(hue);
		for (let i = 0; i < data.data.length; i += 4) {
			const [r, g, b] = applyColorMatrix(
				matrix,
				data.data[i],
				data.data[i + 1],
				data.data[i + 2],
			);
			data.data[i] = r;
			data.data[i + 1] = g;
			data.data[i + 2] = b;
		}
		ctx.putImageData(data, 0, 0);
		hueCache.set(key, canvas);
	}
	return canvas;
}

interface TileVisuals {
	grassFrames: string[];
	waterFrames: string[] | null;
	landAround: boolean[] | null;
	wheat: SpriteAnimation;
	wall: SpriteAnimation;
	bonus: SpriteAnimation;
}

export interface ArrowSpec {
	key: string;
	flatIndices: number[];
	visible: boolean;
	/** Portal index whose color the arrow takes, or null for the default color */
	portalIndex: number | null;
	color: string;
	showArrowHead: boolean;
	extraLength: number;
	extraDirection: Direction | null;
	onDisappear?: () => void;
}

interface ArrowState {
	value: number;
	direction: -1 | 0 | 1;
	startTime: number;
	visible: boolean;
	pathKey: string;
	contours: ReturnType<typeof buildArrowPath>;
}

const wheatParams = (s: TileSnapshot): AnimationParams => ({
	frames: animationWheatFrames.length,
	frameMs: WHEAT_FRAME_MS,
	waitMs: s.waitFrames === null ? null : s.waitFrames * WHEAT_FRAME_MS,
	reverseWaitMs:
		s.reverseWaitFrames === null ? null : s.reverseWaitFrames * WHEAT_FRAME_MS,
});

const wallParams: AnimationParams = {
	frames: wallAnimationFrames.length,
	frameMs: WHEAT_FRAME_MS,
	reverseFrameMs: WHEAT_FRAME_MS * 0.5,
};

function bonusAnimationFrames(type: CellType, isEnclosed: boolean) {
	return type === CellType.bees
		? beeAnimationFrames
		: fruitAnimationFrames(type, isEnclosed);
}

const bonusParams = (s: TileSnapshot): AnimationParams => ({
	frames: bonusAnimationFrames(s.type, s.isEnclosed).length,
	frameMs: BONUS_FRAME_MS,
	// The wait is a time based on the wheat frames, so that everything spreads equally fast
	waitMs: s.waitFrames === null ? null : s.waitFrames * WHEAT_FRAME_MS,
	reverseWaitMs:
		s.reverseWaitFrames === null ? null : s.reverseWaitFrames * WHEAT_FRAME_MS,
});

const isBonusType = (type: CellType) =>
	type === CellType.cherry || type === CellType.apple || type === CellType.bees;

const layers: {
	key: "wheat" | "wall" | "bonus";
	shouldAnimate: (s: TileSnapshot) => boolean;
	params: (s: TileSnapshot) => AnimationParams;
}[] = [
	{
		key: "wheat",
		shouldAnimate: (s) => s.type !== CellType.water && s.isEnclosed,
		params: wheatParams,
	},
	{
		key: "wall",
		shouldAnimate: (s) => s.type === CellType.wall,
		params: () => wallParams,
	},
	{
		key: "bonus",
		shouldAnimate: (s) => isBonusType(s.type) && s.isEnclosed,
		params: bonusParams,
	},
];

/** Draws the board of a level and keeps track of the tile animations */
export class BoardRenderer {
	private visuals: TileVisuals[];
	private portalHues = new Map<number, number>();
	private arrows: ArrowSpec[] = [];
	private arrowStates = new Map<string, ArrowState>();

	constructor(
		private readonly grid: EncloseGrid,
		levelId: number,
	) {
		const now = performance.now();
		this.visuals = grid.flatGrid.map((tile) => {
			const landAround = tile.isWater ? grid.getLandAround(tile) : null;
			const visuals: TileVisuals = {
				grassFrames: grassIdleFrames(seededRandom(levelId + tile.index)),
				waterFrames: landAround
					? waterIdleFrames(seededRandom(levelId + tile.index), landAround)
					: null,
				landAround,
				wheat: new SpriteAnimation(),
				wall: new SpriteAnimation(),
				bonus: new SpriteAnimation(),
			};
			// Like a newly built sprite, start animating right away if needed
			const snapshot = tile.snapshot();
			for (const layer of layers) {
				if (layer.shouldAnimate(snapshot)) {
					visuals[layer.key].animate(now, layer.params(snapshot), false);
				}
			}
			return visuals;
		});

		const portalOffset = seededRandom(levelId).nextDouble() * 360;
		const portalCount = grid.portals.size;
		for (const portalIndex of grid.portals.keys()) {
			this.portalHues.set(
				portalIndex,
				portalOffset + (360 * portalIndex) / portalCount,
			);
		}
	}

	/** Call when a tile has changed, to start or reverse its animations */
	onTileChange(tile: Tile, previous: TileSnapshot) {
		const now = performance.now();
		const current = tile.snapshot();
		const visuals = this.visuals[tile.index];
		for (const layer of layers) {
			const was = layer.shouldAnimate(previous);
			const is = layer.shouldAnimate(current);
			if (!was && is) {
				visuals[layer.key].animate(now, layer.params(current), false);
			} else if (was && !is) {
				visuals[layer.key].animate(now, layer.params(previous), true);
			}
		}
	}

	/** CSS color of the portal arrows of a portal */
	portalLineColor(portalIndex: number) {
		const hue = this.portalHues.get(portalIndex) ?? 0;
		const [r, g, b] = applyColorMatrix(
			hueRotationMatrix(hue),
			...PORTAL_LINE_COLOR,
		);
		return `rgb(${r}, ${g}, ${b})`;
	}

	setArrows(arrows: ArrowSpec[]) {
		this.arrows = arrows;
	}

	/**
	 * @param scale device pixels per cell
	 * @param top device pixels above the board (for sprites reaching above the top row)
	 */
	render(ctx: CanvasRenderingContext2D, scale: number, now: number, top = 0) {
		const idleValue = idleValueAt(now);
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.imageSmoothingEnabled = false;

		for (const tile of this.grid.flatGrid) {
			this.renderTile(ctx, tile, scale, now, idleValue, top);
		}
		ctx.translate(0, top);
		this.renderArrows(ctx, scale, now, idleValue);
		ctx.setTransform(1, 0, 0, 1, 0, 0);
	}

	private renderTile(
		ctx: CanvasRenderingContext2D,
		tile: Tile,
		scale: number,
		now: number,
		idleValue: number,
		top: number,
	) {
		const visuals = this.visuals[tile.index];
		const x0 = Math.round(tile.columnIndex * scale);
		const x1 = Math.round((tile.columnIndex + 1) * scale);
		const y0 = Math.round(top + tile.rowIndex * scale);
		const y1 = Math.round(top + (tile.rowIndex + 1) * scale);
		const width = x1 - x0;
		const minHeight = y1 - y0;

		// Thin border, except towards other water
		const land = visuals.landAround;
		ctx.fillStyle = BORDER_COLOR;
		if (land?.[0] ?? true) ctx.fillRect(x0, y0, 1, minHeight);
		if (land?.[1] ?? true) ctx.fillRect(x0, y0, width, 1);
		if (land?.[2] ?? true) ctx.fillRect(x1 - 1, y0, 1, minHeight);
		if (land?.[3] ?? true) ctx.fillRect(x0, y1 - 1, width, 1);

		/** Sprites fill the width of the cell, keep their aspect ratio and are aligned to the bottom */
		const draw = (image: CanvasImageSource | null, quarterTurns = 0) => {
			if (!image) return;
			const naturalWidth =
				image instanceof HTMLImageElement
					? image.naturalWidth
					: (image as HTMLCanvasElement).width;
			const naturalHeight =
				image instanceof HTMLImageElement
					? image.naturalHeight
					: (image as HTMLCanvasElement).height;
			if (!naturalWidth) return;
			const height = Math.max(
				minHeight,
				Math.round((width * naturalHeight) / naturalWidth),
			);
			if (quarterTurns === 0) {
				ctx.drawImage(image, x0, y1 - height, width, height);
				return;
			}
			ctx.save();
			ctx.translate(x0 + width / 2, y1 - height / 2);
			ctx.rotate((quarterTurns * Math.PI) / 2);
			ctx.drawImage(image, -width / 2, -height / 2, width, height);
			ctx.restore();
		};
		const drawSrc = (src: string | null, quarterTurns = 0) => {
			if (!src) return;
			const image = getImage(src);
			if (isLoaded(image)) draw(image, quarterTurns);
		};
		const idleFrame = (frames: string[]) =>
			frames[
				Math.min(frames.length - 1, Math.floor(idleValue * frames.length))
			];

		if (tile.isGrass) {
			drawSrc(idleFrame(visuals.grassFrames));
		}

		if (!tile.isWater) {
			drawSrc(
				pickFrame(
					visuals.wheat.frameAt(now),
					{
						shouldAnimate: tile.isEnclosed,
						animationFrames: animationWheatFrames,
						endIdleFrames: idleWheatFrames,
					},
					idleValue,
				),
			);
		} else if (visuals.waterFrames && land) {
			drawSrc(idleFrame(visuals.waterFrames));
			NEIGHBOR_INDEX_CORNERS.forEach(([diagonal, a, b], quarterTurns) => {
				// Only needed if the diagonal is land but both sides are water
				if (!land[diagonal] || land[a] || land[b]) return;
				drawSrc(idleFrame(cornerIdleWaterFrames), quarterTurns);
			});
		}

		drawSrc(
			pickFrame(
				visuals.wall.frameAt(now),
				{
					shouldAnimate: tile.isWall,
					animationFrames: wallAnimationFrames,
					endIdleFrames: wallIdleFrames,
				},
				idleValue,
			),
		);

		if (tile.isPortal && tile.portalIndex !== null) {
			const hue = this.portalHues.get(tile.portalIndex) ?? 0;
			draw(getHueRotated(idleFrame(portalIdleFrames), hue));
		}

		if (tile.isBonus) {
			drawSrc(
				pickFrame(
					visuals.bonus.frameAt(now),
					{
						shouldAnimate: tile.isEnclosed,
						animationFrames: bonusAnimationFrames(tile.type, tile.isEnclosed),
						startIdleFrames: stateIdleFrames(tile.type, true),
						endIdleFrames: stateIdleFrames(tile.type, false),
					},
					idleValue,
				),
			);
		}

		if (tile.isMoose) {
			drawSrc(
				pickFrame(
					0,
					{
						shouldAnimate: tile.isEnclosed,
						animationFrames: [],
						startIdleFrames: stateIdleFrames(CellType.moose, true),
						endIdleFrames: stateIdleFrames(CellType.moose, false),
					},
					idleValue,
				),
			);
		}
	}

	private renderArrows(
		ctx: CanvasRenderingContext2D,
		scale: number,
		now: number,
		idleValue: number,
	) {
		const keys = new Set(this.arrows.map((arrow) => arrow.key));
		for (const key of this.arrowStates.keys()) {
			if (!keys.has(key)) this.arrowStates.delete(key);
		}

		for (const arrow of this.arrows) {
			const pathKey = arrow.flatIndices.join(",");
			let state = this.arrowStates.get(arrow.key);
			if (!state) {
				state = {
					value: 0,
					direction: arrow.visible ? 1 : 0,
					startTime: now,
					visible: arrow.visible,
					pathKey: "",
					contours: [],
				};
				this.arrowStates.set(arrow.key, state);
			}
			if (state.pathKey !== pathKey) {
				state.pathKey = pathKey;
				state.contours = buildArrowPath(
					arrow.flatIndices,
					this.grid.gridWidth,
					arrow.extraLength,
					arrow.extraDirection,
				);
			}

			let value =
				state.value +
				(state.direction * (now - state.startTime)) / ARROW_DURATION_MS;
			value = Math.min(1, Math.max(0, value));
			if (state.visible !== arrow.visible) {
				state.visible = arrow.visible;
				state.value = value;
				state.startTime = now;
				state.direction = arrow.visible ? 1 : -1;
			} else if (state.direction === -1 && value === 0) {
				state.direction = 0;
				state.value = 0;
				arrow.onDisappear?.();
			}

			const style: ArrowStyle = {
				color:
					arrow.portalIndex === null
						? arrow.color
						: this.portalLineColor(arrow.portalIndex),
				showArrowHead: arrow.showArrowHead,
				frequency: 2,
			};
			drawArrow(ctx, state.contours, easeInOut(value), idleValue, scale, style);
		}
	}
}
