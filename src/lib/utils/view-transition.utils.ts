import type { OnNavigate } from '$app/navigation';

/**
 * Only a change of page animates. A query-only change (a `?tab=` link) keeps
 * the page, and `popstate` is skipped because mobile browsers already animate
 * their own back gesture: running ours after it would play the move twice.
 */
export const isPageTransition = ({ from, to, type }: Pick<OnNavigate, 'from' | 'to' | 'type'>) =>
	type !== 'popstate' && from !== null && to !== null && from.url.pathname !== to.url.pathname;

/**
 * The `onNavigate` callback of the root layout: the View Transition snapshots
 * the old page, then waits for the new one to render.
 *
 * A navigation that a newer one overtakes before its old page is captured (a
 * quick back) is left unresolved: SvelteKit does not recheck after `onNavigate`,
 * so resolving it would render that page over the newer one. Its `complete`
 * promise rejects when SvelteKit aborts it, so that is handled up front.
 */
type PageNavigation = Pick<OnNavigate, 'from' | 'to' | 'type' | 'complete'>;

export const pageTransitions = () => {
	let latest: PageNavigation | undefined;

	return (navigation: PageNavigation): Promise<void> | undefined => {
		latest = navigation;

		if (!('startViewTransition' in document) || !isPageTransition(navigation)) {
			return;
		}

		const complete = navigation.complete.catch(() => undefined);

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				if (latest !== navigation) {
					return;
				}
				resolve();
				await complete;
			});
		});
	};
};
