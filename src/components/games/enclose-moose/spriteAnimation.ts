/**
 * Frame animation of a sprite layer, a port of the AnimatedSprite widget of the
 * original game: an animation controller in [0, 1] drives a frame value going
 * from -waitFrames to frames + reverseWaitFrames. While the frame value is
 * outside of the animation frames, idle frames are shown instead.
 */

const DEFAULT_FRAME_MS = 40;

export interface AnimationParams {
	/** Number of animation frames */
	frames: number;
	frameMs?: number | null;
	reverseFrameMs?: number | null;
	/** Time to wait before the animation starts */
	waitMs?: number | null;
	/** Time to wait before the reverse animation starts */
	reverseWaitMs?: number | null;
}

export class SpriteAnimation {
	private value = 0;
	private startTime = 0;
	private direction: -1 | 0 | 1 = 0;
	private begin = 0;
	private end = 0;
	private forwardMs = 0;
	private reverseMs = 0;

	private valueAt(now: number) {
		if (this.direction === 0) return this.value;
		const duration = this.direction > 0 ? this.forwardMs : this.reverseMs;
		if (duration <= 0) return this.direction > 0 ? 1 : 0;
		const value =
			this.value + (this.direction * (now - this.startTime)) / duration;
		return Math.min(1, Math.max(0, value));
	}

	/** Current frame value */
	frameAt(now: number) {
		return this.begin + this.valueAt(now) * (this.end - this.begin);
	}

	animate(now: number, params: AnimationParams, reverse: boolean) {
		const frameMs = params.frameMs ?? params.reverseFrameMs ?? DEFAULT_FRAME_MS;
		const waitFrames = (params.waitMs ?? 0) / frameMs;
		const reverseFrameMs =
			params.reverseFrameMs ?? params.frameMs ?? DEFAULT_FRAME_MS;
		const reverseWaitFrames = (params.reverseWaitMs ?? 0) / reverseFrameMs;

		// The animation continues from where it currently is
		this.value = this.valueAt(now);
		this.startTime = now;
		this.begin = -waitFrames;
		this.end = params.frames + reverseWaitFrames;
		this.forwardMs = frameMs * (this.end - this.begin);
		this.reverseMs = reverseFrameMs * (this.end - this.begin);
		this.direction = reverse ? -1 : 1;
	}
}

export interface FrameSelection {
	shouldAnimate: boolean;
	animationFrames?: string[] | null;
	idleFrames?: string[] | null;
	startIdleFrames?: string[] | null;
	endIdleFrames?: string[] | null;
}

/** Which image to show for a frame value, or null for nothing */
export function pickFrame(
	frame: number,
	{
		shouldAnimate,
		animationFrames,
		idleFrames,
		startIdleFrames,
		endIdleFrames,
	}: FrameSelection,
	idleValue: number,
): string | null {
	const length = animationFrames?.length ?? 0;

	if (idleFrames || startIdleFrames || endIdleFrames) {
		if (frame <= 0 || frame >= length) {
			const start = startIdleFrames ?? idleFrames;
			const end = endIdleFrames ?? idleFrames;
			const used = frame <= 0 && !(length === 0 && shouldAnimate) ? start : end;
			if (!used || used.length === 0) return null;
			const index = Math.min(
				used.length - 1,
				Math.max(0, Math.floor(idleValue * used.length)),
			);
			return used[index];
		}
	}

	if (!animationFrames || length === 0) return null;
	return animationFrames[Math.min(length - 1, Math.max(0, Math.trunc(frame)))];
}

/** Flutter's Cubic curve, used for easing */
export function cubicBezier(a: number, b: number, c: number, d: number) {
	const evaluate = (p1: number, p2: number, m: number) =>
		3 * p1 * (1 - m) * (1 - m) * m + 3 * p2 * (1 - m) * m * m + m * m * m;
	return (t: number) => {
		if (t <= 0) return 0;
		if (t >= 1) return 1;
		let start = 0;
		let end = 1;
		for (;;) {
			const midpoint = (start + end) / 2;
			const estimate = evaluate(a, c, midpoint);
			if (Math.abs(t - estimate) < 0.0001) return evaluate(b, d, midpoint);
			if (estimate < t) start = midpoint;
			else end = midpoint;
		}
	};
}

export const easeInOut = cubicBezier(0.42, 0.0, 0.58, 1.0);
