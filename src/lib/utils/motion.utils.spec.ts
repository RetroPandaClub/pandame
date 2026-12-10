import { staggerDelay } from '$lib/utils/motion.utils';
import { describe, expect, it } from 'vitest';

describe('staggerDelay', () => {
	it('starts the first item at once and spaces the next ones evenly', () => {
		expect(staggerDelay(0)).toBe(0);
		expect(staggerDelay(2) - staggerDelay(1)).toBe(staggerDelay(1));
	});

	it('stops growing after the sixth item', () => {
		expect(staggerDelay(6)).toBe(staggerDelay(20));
		expect(staggerDelay(5)).toBeLessThan(staggerDelay(6));
	});
});
