import { disputesStore } from '$lib/stores/disputes.store';
import { derived } from 'svelte/store';

export const disputesLoaded = derived(disputesStore, (disputes) => disputes !== undefined);
