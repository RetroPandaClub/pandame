import { initListStore } from '$lib/stores/list.store';
import type { Dispute } from '$lib/types/dispute';

/** The disputes of those deals, and the ones the user arbitrates. */
export const disputesStore = initListStore<Dispute>();
