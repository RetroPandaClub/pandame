import { listAllMyDeals } from '$lib/services/deal.services';
import { listAllMyDisputes } from '$lib/services/dispute.services';
import { dealsStore } from '$lib/stores/deals.store';
import { disputesStore } from '$lib/stores/disputes.store';

// Raised by every reload and by a sign-out: an answer lands only while its read is the latest.
let latestRead = 0;

/**
 * Reads the caller's deals and disputes into their stores. One list
 * failing leaves its store as it was and does not hold back the other.
 */
export const reloadLists = async (): Promise<void> => {
	const read = ++latestRead;

	const [deals, disputes] = await Promise.allSettled([listAllMyDeals(), listAllMyDisputes()]);

	if (read !== latestRead) {
		return;
	}

	if (deals.status === 'fulfilled') {
		dealsStore.set(deals.value);
	} else {
		console.error('Failed to refresh deals:', deals.reason);
	}

	if (disputes.status === 'fulfilled') {
		disputesStore.set(disputes.value);
	} else {
		console.error('Failed to refresh disputes:', disputes.reason);
	}
};

/** On sign-out: the next session starts loading, never with the previous user's data. */
export const resetLists = (): void => {
	latestRead++;
	dealsStore.reset();
	disputesStore.reset();
};
