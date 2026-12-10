import {
	ConsentStates,
	DealStatuses,
	TERMINAL_DEAL_STATUSES,
	type ConsentState,
	type DealStatusName,
	type SignatureState
} from '$lib/enums/deal-status';
import type {
	ClaimableDeal,
	ConsentKey,
	Deal,
	DealSide,
	DealStatusKey,
	SignatureKey
} from '$lib/types/deal';
import { variantKey } from '$lib/utils/variant.utils';
import { fromNullable } from '@dfinity/utils';
import type { Principal } from '@icp-sdk/core/principal';

export const dealStatus = (
	deal: Pick<Deal, 'status'> | Pick<ClaimableDeal, 'status'>
): DealStatusName => variantKey<DealStatusKey>(deal.status) as DealStatusName;

export const consentState = (consent: Deal['payer_consent']): ConsentState =>
	variantKey<ConsentKey>(consent) as ConsentState;

export const signatureState = (signature: Deal['payer_signature']): SignatureState =>
	variantKey<SignatureKey>(signature) as SignatureState;

export const isTerminal = (status: DealStatusName): boolean =>
	TERMINAL_DEAL_STATUSES.includes(status);

export const isExpired = (deal: Pick<Deal, 'expires_at_ns'>, nowNs: bigint): boolean =>
	deal.expires_at_ns <= nowNs;

// A tip (no bound recipient) can be claimed while it is funded and not expired.
export const isClaimableTip = (
	deal: Pick<Deal, 'recipient' | 'status' | 'expires_at_ns'>,
	nowNs: bigint
): boolean =>
	fromNullable(deal.recipient) === undefined &&
	dealStatus(deal) === DealStatuses.Funded &&
	!isExpired(deal, nowNs);

// `'unknown'` covers the public claim preview, where the viewer isn't a party.
export const sideOf = (
	deal: Pick<Deal, 'payer' | 'recipient'>,
	principal: Principal | undefined
): DealSide => {
	if (principal === undefined) {
		return 'unknown';
	}

	const payer = fromNullable(deal.payer);
	const recipient = fromNullable(deal.recipient);

	if (payer?.toText() === principal.toText()) {
		return 'payer';
	}

	if (recipient?.toText() === principal.toText()) {
		return 'recipient';
	}

	return 'unknown';
};

export const isFullyConsented = (
	deal: Pick<Deal, 'payer_consent' | 'recipient_consent'>
): boolean =>
	consentState(deal.payer_consent) === ConsentStates.Accepted &&
	consentState(deal.recipient_consent) === ConsentStates.Accepted;

// From the caller's point of view: + when funds flow in, - when out.
export const signedAmount = (deal: Pick<Deal, 'amount'>, side: DealSide): bigint =>
	side === 'payer' ? -deal.amount : deal.amount;
