import { arbitratorStore } from '$lib/stores/arbitrator.store';
import { derived } from 'svelte/store';

// True for any registered status; gates the "Profile Arbitrator" entry.
export const isArbitrator = derived(
	arbitratorStore,
	(state) => state !== undefined && state !== null
);
