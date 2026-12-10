import { closeGap, fadeOut, riseIn, staggerDelay } from '$lib/utils/motion.utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reducedMotion = vi.hoisted(() => ({ current: false }));

vi.mock('svelte/motion', () => ({ prefersReducedMotion: reducedMotion }));

const rect = (top: number): DOMRect => ({
	x: 0,
	y: top,
	top,
	left: 0,
	width: 100,
	height: 40,
	right: 100,
	bottom: top + 40,
	toJSON: () => ({})
});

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

describe('list motion', () => {
	afterEach(() => {
		reducedMotion.current = false;
	});

	it('rises each item after the ones before it', () => {
		const config = riseIn(document.createElement('li'), { index: 3 });

		expect(config.duration).toBe(340);
		expect(config.delay).toBe(staggerDelay(3));
	});

	it('fades a leaving item and slides the rest up', () => {
		const node = document.createElement('li');

		expect(fadeOut(node).duration).toBe(180);
		expect(closeGap(node, { from: rect(80), to: rect(40) }).duration).toBe(260);
	});

	it('is instant under reduced motion', () => {
		reducedMotion.current = true;
		const node = document.createElement('li');
		const rise = riseIn(node, { index: 3 });

		expect(rise.duration).toBe(0);
		expect(rise.delay).toBe(0);
		expect(fadeOut(node).duration).toBe(0);
		expect(closeGap(node, { from: rect(80), to: rect(40) }).duration).toBe(0);
	});
});
