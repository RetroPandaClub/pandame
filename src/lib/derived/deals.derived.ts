import { userPrincipal } from '$lib/derived/user.derived';
import { ConsentStates, DealStatuses } from '$lib/enums/deal-status';
import { clockStore } from '$lib/stores/clock.store';
import { dealsStore } from '$lib/stores/deals.store';
import type { Deal } from '$lib/types/deal';
import {
	canSign,
	consentOf,
	dealStatus,
	isExpired,
	isTerminal,
	sideOf
} from '$lib/utils/deal.utils';
import type { Principal } from '@icp-sdk/core/principal';
import { derived } from 'svelte/store';

export const dealsLoaded = derived(dealsStore, (deals) => deals !== undefined);

export const dealsCount = derived(dealsStore, (deals) => deals?.length ?? 0);

export const activeDeals = derived(
	dealsStore,
	(deals) => deals?.filter((deal) => !isTerminal(dealStatus(deal))) ?? []
);

export const settledDeals = derived(
	dealsStore,
	(deals) => deals?.filter((deal) => dealStatus(deal) === DealStatuses.Settled) ?? []
);

export const refundedDeals = derived(
	dealsStore,
	(deals) => deals?.filter((deal) => dealStatus(deal) === DealStatuses.Refunded) ?? []
);

export const cancelledDeals = derived(
	dealsStore,
	(deals) =>
		deals?.filter((deal) => {
			const status = dealStatus(deal);

			return status === DealStatuses.Cancelled || status === DealStatuses.Rejected;
		}) ?? []
);

const needsMyAction = (deal: Deal, principal: Principal, nowNs: bigint): boolean => {
	const side = sideOf(deal, principal);

	return (
		canSign(deal, side, nowNs) ||
		(dealStatus(deal) === DealStatuses.Created &&
			consentOf(deal, side) === ConsentStates.Pending &&
			!isExpired(deal, nowNs))
	);
};

export const dealsAttentionCount = derived(
	[dealsStore, userPrincipal, clockStore],
	([deals, principal, nowNs]) =>
		deals === undefined || principal === undefined
			? 0
			: deals.filter((deal) => needsMyAction(deal, principal, nowNs)).length
);
