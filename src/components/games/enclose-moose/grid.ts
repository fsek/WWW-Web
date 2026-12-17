export enum CellType {
	grass = "grass",
	water = "water",
	wall = "wall",
	portal = "portal",
	cherry = "cherry",
	apple = "apple",
	bees = "bees",
	moose = "moose",
}

const DECODING: Record<string, CellType> = {
	".": CellType.grass,
	"~": CellType.water,
	C: CellType.cherry,
	G: CellType.apple,
	S: CellType.bees,
	H: CellType.moose,
};

function cellTypeFromString(character: string): CellType | null {
	if (/\d/.test(character)) return CellType.portal;
	return DECODING[character] ?? null;
}

const BONUS_SCORES: Partial<Record<CellType, number>> = {
	[CellType.cherry]: 3,
	[CellType.apple]: 10,
	[CellType.bees]: -5,
};

export enum Direction {
	left = "left",
	up = "up",
	right = "right",
	down = "down",
}

/** The parts of a tile which affect how it is drawn and animated */
export interface TileSnapshot {
	type: CellType;
	isEnclosed: boolean;
	waitFrames: number | null;
	reverseWaitFrames: number | null;
}

export type TileChangeListener = (tile: Tile, previous: TileSnapshot) => void;

export class Tile {
	private _type: CellType;
	private _isEnclosed = false;
	// These are really UI things, but they are computed by the enclosure search
	private _waitFrames: number | null = null;
	private _reverseWaitFrames: number | null = null;

	constructor(
		readonly index: number,
		readonly rowIndex: number,
		readonly columnIndex: number,
		type: CellType,
		readonly bonusScore: number,
		readonly portalIndex: number | null,
		private readonly onChange: () => TileChangeListener | null,
	) {
		this._type = type;
	}

	get type() {
		return this._type;
	}
	get isEnclosed() {
		return this._isEnclosed;
	}
	get waitFrames() {
		return this._waitFrames;
	}
	get reverseWaitFrames() {
		return this._reverseWaitFrames;
	}

	get isWall() {
		return this._type === CellType.wall;
	}
	get isWater() {
		return this._type === CellType.water;
	}
	get isGrass() {
		return this._type === CellType.grass;
	}
	get isPortal() {
		return this._type === CellType.portal;
	}
	get isMoose() {
		return this._type === CellType.moose;
	}
	get isBonus() {
		return (
			this._type === CellType.cherry ||
			this._type === CellType.apple ||
			this._type === CellType.bees
		);
	}
	get isOpen() {
		return !(this.isWater || this.isWall);
	}
	get canToggleWall() {
		return this.isGrass || this.isWall;
	}

	snapshot(): TileSnapshot {
		return {
			type: this._type,
			isEnclosed: this._isEnclosed,
			waitFrames: this._waitFrames,
			reverseWaitFrames: this._reverseWaitFrames,
		};
	}

	toggleWall() {
		if (!this.canToggleWall) return;
		this.update({
			type: this.isGrass ? CellType.wall : CellType.grass,
		});
	}

	/** Like the original, wait frames that are not given are reset to null */
	update({
		type,
		isEnclosed,
		waitFrames = null,
		reverseWaitFrames = null,
	}: {
		type?: CellType;
		isEnclosed?: boolean;
		waitFrames?: number | null;
		reverseWaitFrames?: number | null;
	}) {
		const previous = this.snapshot();
		let hasChanged = false;

		if (type !== undefined && type !== this._type) {
			this._type = type;
			hasChanged = true;
		}
		if (isEnclosed !== undefined && isEnclosed !== this._isEnclosed) {
			this._isEnclosed = isEnclosed;
			hasChanged = true;
		}
		if (waitFrames !== this._waitFrames) {
			this._waitFrames = waitFrames;
			hasChanged = true;
		}
		if (reverseWaitFrames !== this._reverseWaitFrames) {
			this._reverseWaitFrames = reverseWaitFrames;
			hasChanged = true;
		}

		if (hasChanged) this.onChange()?.(this, previous);
	}
}

export class EncloseGrid {
	readonly flatGrid: Tile[] = [];
	readonly portals = new Map<number, Tile[]>();
	readonly gridWidth: number;
	readonly gridHeight: number;
	readonly mooseTile: Tile;

	wallsLeft: number;
	score: number | null = null;
	escapePath: Tile[] | null = null;
	escapeDirection: Direction | null = null;

	/** Called whenever a tile changes */
	tileListener: TileChangeListener | null = null;
	/** Called after every enclosure update */
	changeListener: (() => void) | null = null;

	constructor(
		encodedGrid: string,
		readonly wallBudget: number,
	) {
		this.wallsLeft = wallBudget;

		const normalized = encodedGrid.replace(/\r/g, "");
		const gridString = normalized.replace(/\n/g, "");
		const newline = normalized.indexOf("\n");
		this.gridWidth = newline === -1 ? gridString.length : newline;
		this.gridHeight = Math.floor(gridString.length / this.gridWidth);

		let mooseTile: Tile | null = null;
		for (const character of Array.from(gridString)) {
			const flatIndex = this.flatGrid.length;
			const type = cellTypeFromString(character);
			const portalIndex =
				type === CellType.portal ? Number.parseInt(character, 10) : null;
			const tile = new Tile(
				flatIndex,
				Math.floor(flatIndex / this.gridWidth),
				flatIndex % this.gridWidth,
				type ?? CellType.grass,
				(type && BONUS_SCORES[type]) ?? 0,
				portalIndex,
				() => this.tileListener,
			);
			this.flatGrid.push(tile);

			if (portalIndex !== null) {
				const portal = this.portals.get(portalIndex) ?? [];
				portal.push(tile);
				this.portals.set(portalIndex, portal);
			}
			if (type === CellType.moose) mooseTile = tile;
		}

		if (!mooseTile) throw new Error("The level has no moose");
		this.mooseTile = mooseTile;

		this.updateEnclosure();
	}

	toggleWall(tile: Tile, doUpdate = true) {
		if (!tile.canToggleWall) return;

		if (tile.isGrass) {
			if (this.wallsLeft === 0) return;
			tile.toggleWall();
			this.wallsLeft -= 1;
		} else {
			tile.toggleWall();
			this.wallsLeft += 1;
		}

		if (doUpdate) this.updateEnclosure();
	}

	reset(doUpdate = true) {
		this.wallsLeft = this.wallBudget;
		for (const wallIndex of this.getWallIndices()) {
			this.flatGrid[wallIndex].toggleWall();
		}
		if (doUpdate) this.updateEnclosure();
	}

	getEscapeDirections(tile: Tile): Set<Direction> {
		const directions = new Set<Direction>();
		if (tile.columnIndex === 0) directions.add(Direction.left);
		if (tile.rowIndex === 0) directions.add(Direction.up);
		if (tile.columnIndex === this.gridWidth - 1)
			directions.add(Direction.right);
		if (tile.rowIndex === this.gridHeight - 1) directions.add(Direction.down);
		return directions;
	}

	getDirectionalNeighbor(
		tile: Tile,
		direction: Direction,
		secondaryDirection?: Direction,
	): Tile | null {
		const escapeDirections = this.getEscapeDirections(tile);
		if (
			escapeDirections.has(direction) ||
			(secondaryDirection && escapeDirections.has(secondaryDirection))
		) {
			return null;
		}

		const offsets: Record<Direction, number> = {
			[Direction.left]: -1,
			[Direction.up]: -this.gridWidth,
			[Direction.right]: 1,
			[Direction.down]: this.gridWidth,
		};
		const flatIndex =
			tile.index +
			offsets[direction] +
			(secondaryDirection ? offsets[secondaryDirection] : 0);
		return this.flatGrid[flatIndex];
	}

	/**
	 * Neighbors in the order left, up, right, down, then (optionally) the
	 * diagonals left-up, right-up, left-down, right-down, then connected portals.
	 */
	getNeighbors(
		tile: Tile,
		{ includeDiagonal = false, keepNulls = false } = {},
	): (Tile | null)[] {
		const neighbors: (Tile | null)[] = [
			this.getDirectionalNeighbor(tile, Direction.left),
			this.getDirectionalNeighbor(tile, Direction.up),
			this.getDirectionalNeighbor(tile, Direction.right),
			this.getDirectionalNeighbor(tile, Direction.down),
		];
		if (includeDiagonal) {
			neighbors.push(
				this.getDirectionalNeighbor(tile, Direction.left, Direction.up),
				this.getDirectionalNeighbor(tile, Direction.right, Direction.up),
				this.getDirectionalNeighbor(tile, Direction.left, Direction.down),
				this.getDirectionalNeighbor(tile, Direction.right, Direction.down),
			);
		}
		if (tile.portalIndex !== null && tile.isPortal) {
			for (const portalTile of this.portals.get(tile.portalIndex) ?? []) {
				if (portalTile.index !== tile.index) neighbors.push(portalTile);
			}
		}

		if (!keepNulls) {
			return [...new Set(neighbors.filter((n): n is Tile => n !== null))];
		}
		return neighbors;
	}

	/** Breadth first search from the moose, finding either an escape path or the enclosure */
	updateEnclosure() {
		const oldEnclosure = this.getEnclosure();

		const queue: Tile[] = [this.mooseTile];
		const visited = new Map<Tile, number>([[this.mooseTile, 0]]);
		const parentMap = new Map<Tile, Tile | null>([[this.mooseTile, null]]);

		for (let head = 0; head < queue.length; head++) {
			const current = queue[head];

			for (const neighbor of this.getNeighbors(current)) {
				if (!neighbor || visited.has(neighbor) || !neighbor.isOpen) continue;

				parentMap.set(neighbor, current);
				visited.set(neighbor, (visited.get(current) ?? 0) + 1);

				const neighborEscapeDirections = this.getEscapeDirections(neighbor);
				if (neighborEscapeDirections.size > 0) {
					const backtrackPath: Tile[] = [];
					let node: Tile | null | undefined = neighbor;
					while (node) {
						backtrackPath.push(node);
						node = parentMap.get(node);
					}

					this.escapePath = backtrackPath.reverse();
					this.escapeDirection =
						neighborEscapeDirections.values().next().value ?? null;
					this.score = null;
					for (const tile of oldEnclosure ?? []) {
						tile.update({
							isEnclosed: false,
							waitFrames: null,
							reverseWaitFrames: null,
						});
					}
					this.changeListener?.();
					return;
				}

				queue.push(neighbor);
			}
		}

		const enclosure = new Set(visited.keys());

		this.escapePath = null;
		this.escapeDirection = null;

		let score = enclosure.size;
		for (const tile of enclosure) score += tile.bonusScore;
		this.score = score;

		let expandDistances: Map<Tile, number> | null = null;
		if (oldEnclosure) {
			// If the enclosure is expanded, the wheat should start growing from the
			// old enclosure immediately instead of waiting {distance to moose} frames
			expandDistances = new Map();
			for (const tile of enclosure) {
				if (oldEnclosure.has(tile)) {
					expandDistances.set(tile, visited.get(tile) ?? 0);
				} else {
					let distance = 0;
					let node = tile;
					while (!oldEnclosure.has(node)) {
						distance += 1;
						const parent = parentMap.get(node);
						if (!parent) break;
						node = parent;
					}
					expandDistances.set(tile, distance);
				}
			}
		}

		const maxDistance = Math.max(...visited.values());
		const affectedTiles = new Set<Tile>();
		for (const tile of enclosure)
			if (!oldEnclosure?.has(tile)) affectedTiles.add(tile);
		for (const tile of oldEnclosure ?? [])
			if (!enclosure.has(tile)) affectedTiles.add(tile);

		for (const tile of affectedTiles) {
			const distance = visited.get(tile);
			const expandDistance = expandDistances?.get(tile) ?? distance;
			tile.update({
				isEnclosed: enclosure.has(tile),
				waitFrames: expandDistance ?? null,
				reverseWaitFrames:
					distance === undefined ? null : maxDistance - distance,
			});
		}

		this.changeListener?.();
	}

	getWallIndices(): Set<number> {
		return new Set(
			this.flatGrid.filter((tile) => tile.isWall).map((tile) => tile.index),
		);
	}

	getEnclosure(): Set<Tile> | null {
		if (this.escapePath !== null || this.score === null) return null;
		return new Set(this.flatGrid.filter((tile) => tile.isEnclosed));
	}

	/**
	 * For water tiles: whether each neighbor (left, up, right, down, then the
	 * diagonals) is *not* water. Tiles outside the grid count as not water.
	 */
	getLandAround(tile: Tile): boolean[] {
		return this.getNeighbors(tile, {
			includeDiagonal: true,
			keepNulls: true,
		}).map((neighbor) => !(neighbor?.isWater ?? false));
	}
}
