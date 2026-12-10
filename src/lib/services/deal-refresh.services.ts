import { getDeal } from '$lib/services/deal.services';
import { dealsStore } from '$lib/stores/deals.store';
import type { Deal } from '$lib/types/deal';
import { dealStatus, isTerminal } from '$lib/utils/deal.utils';

const DEAL_REFRESH_INTERVAL_MS = 10_000;

/**
 * Keeps one deal in step with the canister while a page shows it: on a
 * light cadence and whenever the tab comes back into view, skipped while
 * it is hidden. Stops by itself once the deal is terminal; the returned
 * function stops it earlier. A failed refresh keeps the last snapshot on
 * screen and the next one retries.
 */
export const watchDeal = ({
	dealId,
	ondeal
}: {
	dealId: bigint;
	ondeal: (deal: Deal) => void;
}): (() => void) => {
	let stopped = false;
	let inFlight = false;

	const refresh = async () => {
		if (stopped || inFlight || document.visibilityState === 'hidden') {
			return;
		}

		inFlight = true;

		try {
			const deal = await getDeal({ dealId });

			if (stopped) {
				return;
			}

			dealsStore.upsert(deal);
			ondeal(deal);

			if (isTerminal(dealStatus(deal))) {
				stop();
			}
		} catch (err) {
			console.error('Deal refresh failed:', err);
		} finally {
			inFlight = false;
		}
	};

	const id = setInterval(refresh, DEAL_REFRESH_INTERVAL_MS);
	window.addEventListener('focus', refresh);
	document.addEventListener('visibilitychange', refresh);

	const stop = () => {
		stopped = true;
		clearInterval(id);
		window.removeEventListener('focus', refresh);
		document.removeEventListener('visibilitychange', refresh);
	};

	return stop;
};
