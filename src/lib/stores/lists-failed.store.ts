import { writable } from 'svelte/store';

/** Whether the last read of the deals or of the disputes failed. */
export const listsFailedStore = writable(false);
