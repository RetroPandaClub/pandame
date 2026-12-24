import { userPrincipal } from '$lib/derived/user.derived';
import { getDeal } from '$lib/services/deal.services';
import { dealsStore } from '$lib/stores/deals.store';
import type { Deal } from '$lib/types/deal';
import { dealStatus, isTerminal, sideOf } from '$lib/utils/deal.utils';
import { get } from 'svelte/store';

const DEAL_REFRESH_INTERVAL_MS = 10_000;

export interface DealWatch {
	/** Reads the deal now, e.g. after an action; any older read still out is dropped. */
	refresh: () => Promise<void>;
	stop: () => void;
}

/**
 * Keeps one deal in step with the canister while a page shows it: on a
 * light cadence and whenever the tab comes back into view, skipped while
 * it is hidden or a read is out. Only the newest read lands, so one that
 * started before an action cannot undo it. Stops by itself once the deal
 * is terminal. A failed read keeps the last snapshot on screen and the
 * next one retries.
 */
export const watchDeal = ({
	dealId,
	ondeal
}: {
	dealId: bigint;
	ondeal: (deal: Deal) => void;
}): DealWatch => {
	let stopped = false;
	let latestRead = 0;
	let inFlight = false;

	const refresh = async () => {
		if (stopped) {
			return;
		}

		const read = ++latestRead;
		inFlight = true;

		try {
			const deal = await getDeal({ dealId });

			if (stopped || read !== latestRead) {
				return;
			}

			// An arbitrator reads deals that are not theirs: the store holds only their own.
			if (sideOf(deal, get(userPrincipal)) !== 'unknown') {
				dealsStore.upsert(deal);
			}

			ondeal(deal);

			if (isTerminal(dealStatus(deal))) {
				stop();
			}
		} catch (err) {
			console.error('Deal refresh failed:', err);
		} finally {
			if (read === latestRead) {
				inFlight = false;
			}
		}
	};

	const tick = () => {
		if (inFlight || document.visibilityState === 'hidden') {
			return;
		}

		refresh();
	};

	const id = setInterval(tick, DEAL_REFRESH_INTERVAL_MS);
	window.addEventListener('focus', tick);
	document.addEventListener('visibilitychange', tick);

	const stop = () => {
		stopped = true;
		clearInterval(id);
		window.removeEventListener('focus', tick);
		document.removeEventListener('visibilitychange', tick);
	};

	return { refresh, stop };
};
