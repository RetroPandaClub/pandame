import {
	ConsentStates,
	DealStatuses,
	SignatureStates,
	TERMINAL_DEAL_STATUSES,
	type ConsentState,
	type DealStatusName,
	type SignatureState
} from '$lib/enums/deal-status';
import { ExpiryPolicies, type ExpiryPolicyName } from '$lib/enums/expiry-policy';
import type {
	ClaimableDeal,
	ConsentKey,
	Deal,
	DealSide,
	DealStatusKey,
	ExpiryPolicy,
	SignatureKey
} from '$lib/types/deal';
import type { Dispute } from '$lib/types/dispute';
import type { Token } from '$lib/types/token';
import { disputeDeadline } from '$lib/utils/dispute.utils';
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

// A closed deal has no deadline left: it shows when it closed instead.
export const closedAtNs = (
	deal: Pick<Deal, 'status' | 'settled_at_ns' | 'refunded_at_ns' | 'updated_at_ns'>
): bigint | undefined => {
	if (!isTerminal(dealStatus(deal))) {
		return undefined;
	}

	return (
		fromNullable(deal.settled_at_ns) ??
		fromNullable(deal.refunded_at_ns) ??
		fromNullable(deal.updated_at_ns)
	);
};

export const dealDispute = (
	deal: Pick<Deal, 'dispute'>,
	disputes: Dispute[] | undefined
): Dispute | undefined => {
	const disputeId = fromNullable(deal.dispute);

	return disputes?.find(({ id }) => id === disputeId);
};

// On a disputed deal the dispute's deadlines decide, not the deal's expiry;
// `undefined` while that dispute is not loaded, and for a closed deal.
export const dealCountdown = ({
	deal,
	dispute,
	t
}: {
	deal: Pick<Deal, 'status' | 'expires_at_ns'>;
	dispute: Dispute | undefined;
	t: I18n;
}): ReturnType<typeof disputeDeadline> | undefined => {
	const status = dealStatus(deal);

	if (isTerminal(status)) {
		return undefined;
	}

	if (status !== DealStatuses.Disputed) {
		return { label: t.deals.row.expires, deadlineNs: deal.expires_at_ns };
	}

	return dispute === undefined ? undefined : disputeDeadline(dispute, t);
};

// Before the deal loads only its id is known, so `title` is optional.
export const dealTitle = (
	{ id, title }: Pick<Deal, 'id'> & Partial<Pick<Deal, 'title'>>,
	t: I18n
): string => fromNullable(title ?? []) ?? t.detail.title.replace('{id}', id.toString());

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

// `undefined` for a viewer who is not a party.
export const consentOf = (
	deal: Pick<Deal, 'payer_consent' | 'recipient_consent'>,
	side: DealSide
): ConsentState | undefined => {
	if (side === 'unknown') {
		return undefined;
	}

	return consentState(side === 'payer' ? deal.payer_consent : deal.recipient_consent);
};

export const signatureOf = (
	deal: Pick<Deal, 'payer_signature' | 'recipient_signature'>,
	side: DealSide
): SignatureState | undefined => {
	if (side === 'unknown') {
		return undefined;
	}

	return signatureState(side === 'payer' ? deal.payer_signature : deal.recipient_signature);
};

// Whose signature is missing on a deal that only one party signed. Nobody can
// sign from the expiry on, so from then on nobody is waited for.
export const waitingFor = (
	deal: Pick<Deal, 'payer_signature' | 'recipient_signature' | 'status' | 'expires_at_ns'>,
	nowNs: bigint
): 'payer' | 'recipient' | undefined => {
	if (dealStatus(deal) !== DealStatuses.Funded || isExpired(deal, nowNs)) {
		return undefined;
	}

	const payerSigned = signatureOf(deal, 'payer') !== SignatureStates.Empty;
	const recipientSigned = signatureOf(deal, 'recipient') !== SignatureStates.Empty;

	if (payerSigned === recipientSigned) {
		return undefined;
	}

	return payerSigned ? 'recipient' : 'payer';
};

export const isFullyConsented = (
	deal: Pick<Deal, 'payer_consent' | 'recipient_consent'>
): boolean =>
	consentState(deal.payer_consent) === ConsentStates.Accepted &&
	consentState(deal.recipient_consent) === ConsentStates.Accepted;

// What the deal shows its amounts in: the symbol, name and decimals its ledger had at create time, so a later ledger change or another selected token does not restate it.
export const dealToken = ({
	token,
	asset
}: Pick<Deal, 'token' | 'asset'> | Pick<ClaimableDeal, 'token' | 'asset'>): Token => ({
	ledgerCanisterId: asset.Icrc.toText(),
	...token
});

// + for the recipient, - for the payer: the way the deal moves the money when it
// settles, whatever its status.
export const signedAmount = (deal: Pick<Deal, 'amount'>, side: DealSide): bigint =>
	side === 'payer' ? -deal.amount : deal.amount;

export const expiryPolicyName = (policy: ExpiryPolicy): ExpiryPolicyName =>
	variantKey<ExpiryPolicyName>(policy as Record<ExpiryPolicyName, unknown>);

const EXPIRY_POLICY_BY_NAME: Record<ExpiryPolicyName, ExpiryPolicy> = {
	ReleaseToRecipient: { ReleaseToRecipient: null },
	RefundToPayer: { RefundToPayer: null },
	OpenDispute: { OpenDispute: null }
};

export const expiryPolicyFromName = (name: ExpiryPolicyName): ExpiryPolicy =>
	EXPIRY_POLICY_BY_NAME[name];

export const expiryPolicyCopy = (
	name: ExpiryPolicyName,
	t: I18n
): { title: string; description: string } =>
	({
		[ExpiryPolicies.ReleaseToRecipient]: {
			title: t.expiry_policy.release_title,
			description: t.expiry_policy.release_description
		},
		[ExpiryPolicies.RefundToPayer]: {
			title: t.expiry_policy.refund_title,
			description: t.expiry_policy.refund_description
		},
		[ExpiryPolicies.OpenDispute]: {
			title: t.expiry_policy.dispute_title,
			description: t.expiry_policy.dispute_description
		}
	})[name];

// Only a two-party deal before any dispute: a tip has no policy, and once
// disputed or closed the expiry no longer decides. The canister applies it to a
// funded deal alone: one still waiting for a consent at its expiry stays as it
// is until a party cancels or declines it.
export const expiryPolicyApplies = (
	deal: Pick<Deal, 'recipient' | 'status' | 'expires_at_ns'>,
	nowNs: bigint
): boolean => {
	const status = dealStatus(deal);

	return (
		fromNullable(deal.recipient) !== undefined &&
		(status === DealStatuses.Funded || (status === DealStatuses.Created && !isExpired(deal, nowNs)))
	);
};
