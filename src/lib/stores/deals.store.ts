import { initListStore } from '$lib/stores/list.store';
import type { Deal } from '$lib/types/deal';

/** The deals the signed-in user is a party to. */
export const dealsStore = initListStore<Deal>();
