import { ConsentStates, DealStatuses, SignatureStates } from '$lib/enums/deal-status';
import { dealsStore } from '$lib/stores/deals.store';
import { userStore } from '$lib/stores/user.store';
import type { Deal } from '$lib/types/deal';
import { consentState, dealStatus, sideOf, signatureState } from '$lib/utils/deal.utils';
import { Principal } from '@icp-sdk/core/principal';
import { derived } from 'svelte/store';

export const dealsLoaded = derived(dealsStore, (deals) => deals !== undefined);

const needsMyAction = (deal: Deal, principal: Principal): boolean => {
	const side = sideOf(deal, principal);
	if (side === 'unknown') {
		return false;
	}

	const status = dealStatus(deal);

	if (status === DealStatuses.Created) {
		const consent =
			side === 'payer' ? consentState(deal.payer_consent) : consentState(deal.recipient_consent);
		return consent === ConsentStates.Pending;
	}

	if (status === DealStatuses.Funded) {
		const signature =
			side === 'payer'
				? signatureState(deal.payer_signature)
				: signatureState(deal.recipient_signature);
		return signature === SignatureStates.Empty;
	}

	return false;
};

export const dealsAttentionCount = derived([dealsStore, userStore], ([deals, user]) => {
	if (deals === undefined || user === null || user === undefined) {
		return 0;
	}

	let principal: Principal;
	try {
		principal = Principal.fromText(user.key);
	} catch {
		return 0;
	}

	return deals.reduce((acc, deal) => (needsMyAction(deal, principal) ? acc + 1 : acc), 0);
});
