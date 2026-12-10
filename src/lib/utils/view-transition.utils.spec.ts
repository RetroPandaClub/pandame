import type { NavigationTarget, OnNavigate } from '$app/navigation';
import { isPageTransition } from '$lib/utils/view-transition.utils';
import { describe, expect, it } from 'vitest';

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
