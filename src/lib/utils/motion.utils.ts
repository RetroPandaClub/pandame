import { type AnimationConfig, flip } from 'svelte/animate';
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { type TransitionConfig, fade, fly } from 'svelte/transition';

const RISE_PX = 14;
const RISE_MS = 340;
const STAGGER_MS = 45;
// Past the sixth card the rest arrive together, so a long list never makes the user wait.
const STAGGER_CAP = 6;
const LEAVE_MS = 180;
const CLOSE_GAP_MS = 260;

export const staggerDelay = (index: number): number => Math.min(index, STAGGER_CAP) * STAGGER_MS;

const motionMs = (ms: number): number => (prefersReducedMotion.current ? 0 : ms);

/** List item intro: rises a little, one after the other. Use as `in:riseIn|global={{ index }}`. */
export const riseIn = (node: Element, { index }: { index: number }): TransitionConfig =>
	fly(node, {
		y: RISE_PX,
		duration: motionMs(RISE_MS),
		delay: motionMs(staggerDelay(index)),
		easing: cubicOut
	});

export const fadeOut = (node: Element): TransitionConfig =>
	fade(node, { duration: motionMs(LEAVE_MS) });

/** `animate:` for keyed lists: the items left behind slide up to close the gap. */
export const closeGap = (node: Element, rects: { from: DOMRect; to: DOMRect }): AnimationConfig =>
	flip(node, rects, { duration: motionMs(CLOSE_GAP_MS), easing: cubicOut });
