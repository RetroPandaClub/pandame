import { clockStore } from '$lib/stores/clock.store';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('clock.store', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(1_000);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('should give the current time in nanoseconds', () => {
		expect(get(clockStore)).toBe(1_000_000_000n);
	});

	it('should tick every second while subscribed', () => {
		const seen: bigint[] = [];
		const unsubscribe = clockStore.subscribe((nowNs) => seen.push(nowNs));

		vi.advanceTimersByTime(2_000);
		unsubscribe();

		expect(seen).toEqual([1_000_000_000n, 2_000_000_000n, 3_000_000_000n]);
	});
});
