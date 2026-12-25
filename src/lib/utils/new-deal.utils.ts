import { DEAL_NOTE_MAX_BYTES, DEAL_TITLE_MAX_BYTES } from '$lib/constants/deal.constants';
import { fitsInBytes } from '$lib/utils/format.utils';
import type { Principal } from '@icp-sdk/core/principal';

export interface NewDealIssues {
	counterparty?: 'invalid' | 'self';
	title?: 'too-long';
	agreement?: 'too-long';
}

/**
 * What stops a new deal, said before any money moves: what the escrow would
 * refuse, and the user's own wallet, which it would take as a tip or as a deal
 * without a payer.
 */
export const newDealIssues = ({
	counterpartyText,
	counterparty,
	self,
	title,
	agreement
}: {
	counterpartyText: string;
	/** `counterpartyText` read as a principal, `undefined` when it is not one. */
	counterparty: Principal | undefined;
	self: string | undefined;
	title: string;
	agreement: string;
}): NewDealIssues => {
	const counterpartyIssue = (): NewDealIssues['counterparty'] => {
		if (counterparty === undefined) {
			return counterpartyText.trim().length === 0 ? undefined : 'invalid';
		}

		if (counterparty.isAnonymous()) {
			return 'invalid';
		}

		return counterparty.toText() === self ? 'self' : undefined;
	};

	return {
		counterparty: counterpartyIssue(),
		title: fitsInBytes(title, DEAL_TITLE_MAX_BYTES) ? undefined : 'too-long',
		agreement: fitsInBytes(agreement, DEAL_NOTE_MAX_BYTES) ? undefined : 'too-long'
	};
};
