import { SECOND_IN_MS } from '$lib/constants/app.constants';
import { msToNs } from '$lib/utils/format.utils';
import { readable } from 'svelte/store';

const nowNs = (): bigint => msToNs(Date.now());

// Ticks once a second while anything subscribes, so an expiry gate
// flips at the deadline rather than at the next poll. It restarts
// from the current time on every first subscription.
export const clockStore = readable(nowNs(), (set) => {
	set(nowNs());
	const id = setInterval(() => set(nowNs()), SECOND_IN_MS);

	return () => clearInterval(id);
});
