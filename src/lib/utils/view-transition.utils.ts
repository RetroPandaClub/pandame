import type { OnNavigate } from '$app/navigation';

/**
 * Only a change of page animates. A query-only change (a `?tab=` link) keeps
 * the page, and `popstate` is skipped because mobile browsers already animate
 * their own back gesture: running ours after it would play the move twice.
 */
export const isPageTransition = ({ from, to, type }: Pick<OnNavigate, 'from' | 'to' | 'type'>) =>
	type !== 'popstate' && from !== null && to !== null && from.url.pathname !== to.url.pathname;
