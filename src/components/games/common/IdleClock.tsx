"use client";

import {
	type PropsWithChildren,
	createContext,
	useContext,
	useEffect,
	useState,
} from "react";

/**
 * The games use a shared "idle" animation loop with a period of one second.
 * All idle animations (sprite idle frames, wiggling text, dashed arrows) step
 * at most four times per second, so a clock ticking every 250 ms is enough to
 * drive every DOM based idle animation.
 */
export const IDLE_PERIOD_MS = 1000;
const TICKS_PER_PERIOD = 4;
const TICK_MS = IDLE_PERIOD_MS / TICKS_PER_PERIOD;

/** Value in [0, 1) of the idle loop at the given time (like an AnimationController on repeat) */
export function idleValueAt(now: number) {
	return (now % IDLE_PERIOD_MS) / IDLE_PERIOD_MS;
}

const IdleTickContext = createContext(0);

export function IdleClockProvider({ children }: PropsWithChildren) {
	const [tick, setTick] = useState(() =>
		Math.floor(performance.now() / TICK_MS),
	);

	useEffect(() => {
		let timeout: ReturnType<typeof setTimeout>;
		const schedule = () => {
			const now = performance.now();
			const delay = TICK_MS - (now % TICK_MS) + 1;
			timeout = setTimeout(() => {
				setTick(Math.floor(performance.now() / TICK_MS));
				schedule();
			}, delay);
		};
		schedule();
		return () => clearTimeout(timeout);
	}, []);

	return (
		<IdleTickContext.Provider value={tick}>{children}</IdleTickContext.Provider>
	);
}

/**
 * Returns a step counter which changes `frequency` times per idle period.
 * `frequency` must divide 4 (1, 2 or 4).
 */
export function useIdleStep(frequency = 2) {
	const tick = useContext(IdleTickContext);
	return Math.floor((tick * frequency) / TICKS_PER_PERIOD);
}

/** Current idle value in [0, 1), quantized to the clock ticks */
export function useIdleValue() {
	const tick = useContext(IdleTickContext);
	return (tick % TICKS_PER_PERIOD) / TICKS_PER_PERIOD;
}
