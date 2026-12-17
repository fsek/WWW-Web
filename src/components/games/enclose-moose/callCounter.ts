import { useEffect, useReducer, useRef } from "react";

/**
 * Counts calls that expire after a duration. Something is "shown" while at
 * least one call for its key has not expired yet, which lets repeated calls
 * extend how long it is shown.
 */
export class CallCounter<K, V> {
	private counts = new Map<K, number>();
	private values = new Map<K, V>();
	private timers = new Map<K, ReturnType<typeof setTimeout>[]>();
	private listeners = new Set<() => void>();

	subscribe(listener: () => void) {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}

	private notify() {
		for (const listener of this.listeners) listener();
	}

	getCount(key: K) {
		return this.counts.get(key);
	}

	getValue(key: K) {
		return this.values.get(key);
	}

	increment(key: K, value: V, durationMs = 4000) {
		this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
		this.values.set(key, value);
		this.notify();

		const timer = setTimeout(() => {
			const count = this.counts.get(key);
			if (count === undefined) return;
			if (count === 1) {
				this.counts.set(key, 0);
				this.notify();
			} else {
				this.counts.set(key, count - 1);
			}
			this.timers.get(key)?.shift();
		}, durationMs);
		const timers = this.timers.get(key) ?? [];
		timers.push(timer);
		this.timers.set(key, timers);
	}

	/** Whether there are calls for the key that have not expired */
	isNotEmpty(key: K) {
		return (this.counts.get(key) ?? 0) !== 0;
	}

	/** Whether the key has been called and not removed */
	exists(key: K) {
		return this.counts.has(key);
	}

	keys() {
		return [...this.counts.keys()];
	}

	remove(key: K) {
		this.counts.delete(key);
		this.values.delete(key);
		for (const timer of this.timers.get(key) ?? []) clearTimeout(timer);
		this.timers.delete(key);
		this.notify();
	}

	removeAll() {
		for (const key of [...this.counts.keys()]) this.remove(key);
	}
}

/** A call counter that re-renders the component when it changes */
export function useCallCounter<K, V>() {
	const ref = useRef<CallCounter<K, V> | null>(null);
	if (ref.current === null) ref.current = new CallCounter<K, V>();
	const counter = ref.current;
	const [, forceUpdate] = useReducer((x: number) => x + 1, 0);

	useEffect(() => {
		const unsubscribe = counter.subscribe(forceUpdate);
		return () => {
			unsubscribe();
			counter.removeAll();
		};
	}, [counter]);

	return counter;
}
