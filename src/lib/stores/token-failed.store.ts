import { writable } from 'svelte/store';

/** Whether the last read of a token from its ledger failed. */
export const tokenFailedStore = writable(false);
