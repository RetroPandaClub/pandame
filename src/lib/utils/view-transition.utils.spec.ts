import type { NavigationTarget, OnNavigate } from '$app/navigation';
import { isPageTransition, pageTransitions } from '$lib/utils/view-transition.utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const target = (href: string): NavigationTarget => ({
	url: new URL(href, 'https://pandame.test'),
	params: {},
	route: { id: null },
	scroll: null
});

const nav = (from: string | null, to: string | null, type: OnNavigate['type'] = 'link') => ({
	from: from === null ? null : target(from),
	to: to === null ? null : target(to),
	type
});

describe('isPageTransition', () => {
	it('animates a move to another page', () => {
		expect(isPageTransition(nav('/transactions', '/deals/41'))).toBe(true);
		expect(isPageTransition(nav('/deals/41', '/', 'goto'))).toBe(true);
	});

	it('keeps still when only the query changes', () => {
		expect(isPageTransition(nav('/transactions', '/transactions?tab=active', 'goto'))).toBe(false);
	});

	it('leaves the back gesture to the browser', () => {
		expect(isPageTransition(nav('/deals/41', '/transactions', 'popstate'))).toBe(false);
	});

	it('does not animate without both ends', () => {
		expect(isPageTransition(nav(null, '/'))).toBe(false);
		expect(isPageTransition(nav('/', null))).toBe(false);
	});
});

describe('pageTransitions', () => {
	// A navigation whose `complete` the test settles by hand.
	const navigation = (from: string, to: string, type: OnNavigate['type'] = 'link') => {
		let settle = { resolve: () => {}, reject: (_: Error) => {} };
		const complete = new Promise<void>((resolve, reject) => {
			settle = { resolve, reject };
		});
		return { ...nav(from, to, type), complete, ...settle };
	};

	// Holds the View Transition update callbacks until the test runs them, as
	// the browser does once it has captured the old page.
	const captures: (() => Promise<void>)[] = [];
	const startViewTransition = vi.fn((update: () => Promise<void>) => {
		captures.push(update);
	});

	const settled = async (promise: Promise<void> | undefined) => {
		let done = false;
		promise?.then(() => (done = true));
		await vi.advanceTimersByTimeAsync(0);
		return done;
	};

	beforeEach(() => vi.useFakeTimers());

	afterEach(() => {
		vi.useRealTimers();
		captures.length = 0;
		startViewTransition.mockClear();
		Reflect.deleteProperty(document, 'startViewTransition');
	});

	const withViewTransitions = () =>
		Object.defineProperty(document, 'startViewTransition', {
			value: startViewTransition,
			configurable: true
		});

	it('lets the navigation render once the old page is captured', async () => {
		withViewTransitions();
		const forward = navigation('/transactions', '/deals/41');
		const held = pageTransitions()(forward);

		expect(await settled(held)).toBe(false);
		const update = captures[0]?.();
		expect(await settled(held)).toBe(true);
		forward.resolve();
		await update;
	});

	it('never renders a navigation a quick back has overtaken', async () => {
		withViewTransitions();
		const onNavigate = pageTransitions();
		const forward = navigation('/transactions', '/deals/41');
		const held = onNavigate(forward);

		expect(onNavigate(navigation('/deals/41', '/transactions', 'popstate'))).toBeUndefined();
		void captures[0]?.();

		expect(await settled(held)).toBe(false);
	});

	it('handles the rejection of an aborted navigation', async () => {
		withViewTransitions();
		const unhandled = vi.fn();
		process.on('unhandledRejection', unhandled);
		const onNavigate = pageTransitions();
		const forward = navigation('/transactions', '/deals/41');
		onNavigate(forward);
		onNavigate(navigation('/deals/41', '/transactions', 'popstate'));

		forward.reject(new Error('navigation aborted'));
		await captures[0]?.();
		await vi.advanceTimersByTimeAsync(0);

		process.off('unhandledRejection', unhandled);
		expect(unhandled).not.toHaveBeenCalled();
	});

	it('skips the transition where the browser has none', () => {
		expect(pageTransitions()(navigation('/transactions', '/deals/41'))).toBeUndefined();
		expect(startViewTransition).not.toHaveBeenCalled();
	});
});
