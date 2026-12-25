import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { ESCROW_CANISTER_ID } from '$lib/constants/canisters.constants';
import { SETTLEMENT_LEDGER } from '$lib/constants/tokens.constants';
import { ConsentStates } from '$lib/enums/deal-status';
import type { ExpiryPolicyName } from '$lib/enums/expiry-policy';
import { getIdentityOrAnonymous, safeGetIdentityOnce } from '$lib/services/identity.services';
import { dealsStore } from '$lib/stores/deals.store';
import type { Deal, ExpiryPolicy, FeeSchedule } from '$lib/types/deal';
import type { TokenLedger } from '$lib/types/token';
import { consentState, expiryPolicyFromName, sideOf } from '$lib/utils/deal.utils';
import { emit } from '$lib/utils/events.utils';
import { readAllPages } from '$lib/utils/pagination.utils';
import { oneAtATime } from '$lib/utils/turn.utils';
import { toNullable } from '@dfinity/utils';
import type { IcrcAccount } from '@icp-sdk/canisters/ledger/icrc';
import { Principal } from '@icp-sdk/core/principal';

const reflectDeal = (deal: EscrowDid.DealView): void => {
	dealsStore.upsert(deal);
	emit({ message: 'pandameReloadDeals' });
};

interface CreateDealRequest {
	amount: bigint;
	expires_at_ns: bigint;
	title?: string;
	note?: string;
	recipient?: Principal;
	payer?: Principal;
	token?: TokenLedger;
	/** Pinned at create time; canister rejects values outside its configured range. */
	panelSize?: number;
	/** Unset keeps the canister default; dropped for a tip, which has no policy. */
	expiryPolicy?: ExpiryPolicyName;
}

const opt = <T>(value: T | undefined): [] | [T] => toNullable(value);

// The canister refuses any policy on a tip with `ValidationError`.
const expiryPolicyArg = ({
	role,
	expiryPolicy
}: {
	role: CreateRole;
	expiryPolicy?: ExpiryPolicyName;
}): [] | [ExpiryPolicy] =>
	role === 'tip-create' || expiryPolicy === undefined ? [] : [expiryPolicyFromName(expiryPolicy)];

// The escrow is the same spender for every deal and a new approval replaces the
// one before: two "approve, then pull" at once would leave one pull short.
const inTurn = oneAtATime();

/**
 * Every create needs a pre-approval because `create_deal` pulls the
 * creator's deposit in the same call. Two-party amounts aren't known
 * until the deal is created, so we over-approve worst-case (harmless:
 * the canister pulls only what it needs and the leftover expires with
 * the deal). A tip pulls only its amount.
 *
 * `{ created, funded }` is kept for call-site compatibility; for
 * two-party deals `funded` is the `Created` snapshot; it flips to
 * `Funded` when the counterparty consents.
 */
export const createAndFundDeal = (
	request: CreateDealRequest
): Promise<{ created: EscrowDid.DealView; funded: EscrowDid.DealView }> =>
	inTurn(async () => {
		const identity = await safeGetIdentityOnce();
		const token = request.token ?? SETTLEMENT_LEDGER;
		const ledger = createdLedger(token);
		const role = inferCreateRole(request);

		const ledgerFee = await ledgerApi.transactionFee({
			identity,
			ledgerCanisterId: token.ledgerCanisterId
		});

		await ledgerApi.approve({
			identity,
			ledgerCanisterId: token.ledgerCanisterId,
			amount: await createApprovalAmount({ role, amount: request.amount, ledgerFee }),
			spender: spenderAccount(),
			expiresAt: request.expires_at_ns
		});

		const created = await escrowApi.createDeal({
			identity,
			params: {
				amount: request.amount,
				expires_at_ns: request.expires_at_ns,
				title: opt(request.title),
				note: opt(request.note),
				recipient: opt(request.recipient),
				payer: opt(request.payer),
				asset: { Icrc: ledger },
				panel_size: opt(request.panelSize),
				expiry_policy: expiryPolicyArg({ role, expiryPolicy: request.expiryPolicy })
			}
		});

		reflectDeal(created);

		return { created, funded: created };
	});

/**
 * Tip-claim entrypoint (`/claim/[deal_id]`). Open deals require the
 * `claimCode`. Bound-deal UIs should call `signYes` / `signNo`
 * directly; `acceptDeal` aliases `sign_yes` for them, which is
 * confusing in flows that don't model signatures.
 */
export const acceptDeal = async ({
	dealId,
	claimCode
}: {
	dealId: bigint;
	claimCode?: string;
}): Promise<EscrowDid.DealView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.acceptDeal({ identity, dealId, claimCode });
	reflectDeal(updated);
	return updated;
};

/** Bound-deal only; tips trap with `DisputeRequiresBoundRecipient`. */
export const signYes = async ({ dealId }: { dealId: bigint }): Promise<EscrowDid.DealView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.signYes({ identity, dealId });
	reflectDeal(updated);
	return updated;
};

/** Bound-deal only; tips trap with `DisputeRequiresBoundRecipient`. */
export const signNo = async ({ dealId }: { dealId: bigint }): Promise<EscrowDid.DealView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.signNo({ identity, dealId });
	reflectDeal(updated);
	return updated;
};

/**
 * Pre-approves only when the caller still owes a deposit; pure
 * state-flip consents (e.g. payer on a 3a deal) skip it. Amounts are
 * exact because the deal snapshot already carries the fees.
 */
export const consentDeal = ({ deal }: { deal: Deal }): Promise<EscrowDid.DealView> =>
	inTurn(async () => {
		const identity = await safeGetIdentityOnce();
		const role = inferConsentRole(deal, identity.getPrincipal());

		if (role !== undefined) {
			const ledgerCanisterId = deal.asset.Icrc.toText();
			const ledgerFee = await ledgerApi.transactionFee({ identity, ledgerCanisterId });

			await ledgerApi.approve({
				identity,
				ledgerCanisterId,
				amount: preApprovalAmount({
					role,
					amount: deal.amount,
					disputeReservePerParty: deal.fees.dispute_reserve_per_party,
					ledgerFee
				}),
				spender: spenderAccount(),
				expiresAt: deal.expires_at_ns
			});
		}

		const updated = await escrowApi.consentDeal({ identity, dealId: deal.id });
		reflectDeal(updated);
		return updated;
	});

export const rejectDeal = async ({ dealId }: { dealId: bigint }): Promise<EscrowDid.DealView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.rejectDeal({ identity, dealId });
	reflectDeal(updated);
	return updated;
};

export const cancelDeal = async ({ dealId }: { dealId: bigint }): Promise<EscrowDid.DealView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.cancelDeal({ identity, dealId });
	reflectDeal(updated);
	return updated;
};

export const reclaimDeal = async ({ dealId }: { dealId: bigint }): Promise<EscrowDid.DealView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.reclaimDeal({ identity, dealId });
	reflectDeal(updated);
	return updated;
};

export const listMyDeals = async ({
	offset,
	limit
}: {
	offset?: bigint;
	limit?: bigint;
} = {}): Promise<EscrowDid.DealView[]> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.listMyDeals({ identity, offset, limit });
};

// One identity for every page, so a sign-in change mid-load cannot mix two accounts.
export const listAllMyDeals = async (): Promise<EscrowDid.DealView[]> => {
	const identity = await safeGetIdentityOnce();

	return await readAllPages(({ offset, limit }) =>
		escrowApi.listMyDeals({ identity, offset, limit })
	);
};

export const getDeal = async ({ dealId }: { dealId: bigint }): Promise<EscrowDid.DealView> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.getDeal({ identity, dealId });
};

// The deal's creator and parties read it without `claimCode`; anyone else needs it.
export const getClaimableDeal = async ({
	dealId,
	claimCode
}: {
	dealId: bigint;
	claimCode?: string;
}): Promise<EscrowDid.ClaimableDealView> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.getClaimableDeal({ identity, dealId, claimCode });
};

// Public schedule: anyone may read it, signed in or not.
export const getFees = async (): Promise<FeeSchedule> =>
	await escrowApi.getFees({ identity: await getIdentityOrAnonymous() });

export const getReliability = async ({
	principal
}: {
	principal: Principal;
}): Promise<EscrowDid.ReliabilityView> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.getReliability({ identity, principal });
};

const createdLedger = (token?: TokenLedger): Principal =>
	Principal.fromText((token ?? SETTLEMENT_LEDGER).ledgerCanisterId);

// Canister calls `icrc2_transfer_from` with no spender subaccount, so
// allowances must target the default subaccount.
const spenderAccount = (): IcrcAccount => ({
	owner: ESCROW_CANISTER_ID,
	subaccount: undefined
});

// Mirrors the canister's `compute_deal_fees`: half the arbitration
// fee, rounded up, where the fee is the larger of the bps share and
// the minimum.
const disputeReservePerParty = (amount: bigint, fees: FeeSchedule): bigint => {
	const bpsFee = (amount * BigInt(fees.arbitration_fee_bps)) / 10_000n;
	const arbitrationFee = bpsFee > fees.arbitration_min_fee ? bpsFee : fees.arbitration_min_fee;

	return (arbitrationFee + 1n) / 2n;
};

/**
 * Anti-spam creation fee of a bound deal, in the deal token's units.
 * Mirrors the canister's `Config::fees_for`: the schedule gives a
 * multiple of the ledger's own transfer fee, so the same schedule
 * quotes every token right.
 */
export const creationFee = ({
	fees,
	ledgerFee
}: {
	fees: FeeSchedule;
	ledgerFee: bigint;
}): bigint => BigInt(fees.creation_fee_multiplier) * ledgerFee;

/** Each variant carries only the inputs its deposit math needs. */
export type CreateDepositCall =
	| { role: 'tip-create'; amount: bigint; ledgerFee: bigint }
	| { role: 'payer-create'; amount: bigint; ledgerFee: bigint; fees: FeeSchedule }
	| { role: 'recipient-create'; amount: bigint; ledgerFee: bigint; fees: FeeSchedule };

export type CreateRole = CreateDepositCall['role'];

/** What the creator of a deal pays at `create_deal`, line by line. */
export interface CreateDeposit {
	/** The creator's share of the deal amount: all of it for a payer, none for a recipient. */
	amount: bigint;
	/** Returned when the deal closes without a dispute. */
	disputeReserve: bigint;
	creationFee: bigint;
	/** One `transfer_from` fee per pull. */
	ledgerFees: bigint;
	total: bigint;
}

const withTotal = (parts: Omit<CreateDeposit, 'total'>): CreateDeposit => ({
	...parts,
	total: parts.amount + parts.disputeReserve + parts.creationFee + parts.ledgerFees
});

/**
 * Mirrors the canister's create-time pulls: a tip pulls only its
 * amount; a two-party deal pulls the creator's deposit (amount and
 * reserve for a payer, the reserve alone for a recipient), then the
 * creation fee, each `transfer_from` with its own ledger fee.
 */
export const createDeposit = (call: CreateDepositCall): CreateDeposit => {
	if (call.role === 'tip-create') {
		return withTotal({
			amount: call.amount,
			disputeReserve: 0n,
			creationFee: 0n,
			ledgerFees: call.ledgerFee
		});
	}

	return withTotal({
		amount: call.role === 'payer-create' ? call.amount : 0n,
		disputeReserve: disputeReservePerParty(call.amount, call.fees),
		creationFee: creationFee(call),
		ledgerFees: 2n * call.ledgerFee
	});
};

export type PreApprovalCall =
	| CreateDepositCall
	| { role: 'recipient-consent'; disputeReservePerParty: bigint; ledgerFee: bigint }
	| {
			role: 'payer-consent';
			amount: bigint;
			disputeReservePerParty: bigint;
			ledgerFee: bigint;
	  };

/**
 * Allowance the caller must grant before the matching `create_deal` /
 * `consent_deal` call. The `+1` tail covers an ICRC-2 approve
 * rounding edge: `icrc2_approve` charges its ledger fee from the
 * allowance itself, so an off-by-one would later trap as
 * `CreationFeeRequired` / `DisputeReserveRequired`. Create roles take
 * the deposit from the live fee schedule (no deal snapshot yet);
 * consent roles read the exact reserve off the deal.
 */
export const preApprovalAmount = (call: PreApprovalCall): bigint => {
	switch (call.role) {
		case 'recipient-consent':
			return call.disputeReservePerParty + call.ledgerFee + 1n;
		case 'payer-consent':
			return call.amount + call.disputeReservePerParty + 2n * call.ledgerFee + 1n;
		default:
			return createDeposit(call).total + 1n;
	}
};

// A tip needs no fee schedule: it deposits only its amount.
const createApprovalAmount = async ({
	role,
	amount,
	ledgerFee
}: {
	role: CreateRole;
	amount: bigint;
	ledgerFee: bigint;
}): Promise<bigint> => {
	if (role === 'tip-create') {
		return preApprovalAmount({ role, amount, ledgerFee });
	}

	return preApprovalAmount({ role, amount, ledgerFee, fees: await getFees() });
};

// Mirrors the canister's "caller is whichever side wasn't pre-bound"
// rule so we can pre-approve without round-tripping the deal first.
// The "both bound" case is ambiguous; we resolve as payer because the
// create-deal UI never produces it today.
export const inferCreateRole = (
	req: Pick<CreateDealRequest, 'recipient' | 'payer'>
): CreateRole => {
	const hasRecipient = req.recipient !== undefined;
	const hasPayer = req.payer !== undefined;
	if (!hasRecipient && !hasPayer) {
		return 'tip-create';
	}
	if (hasRecipient && !hasPayer) {
		return 'payer-create';
	}
	if (!hasRecipient && hasPayer) {
		return 'recipient-create';
	}
	return 'payer-create';
};

// `undefined` means the caller has nothing to deposit (pure state
// flip); the canister still accepts the call.
const inferConsentRole = (
	deal: Deal,
	caller: Principal
): 'recipient-consent' | 'payer-consent' | undefined => {
	const callerSide = sideOf(deal, caller);

	if (
		callerSide === 'recipient' &&
		consentState(deal.recipient_consent) === ConsentStates.Pending
	) {
		return 'recipient-consent';
	}

	if (callerSide === 'payer' && consentState(deal.payer_consent) === ConsentStates.Pending) {
		return 'payer-consent';
	}

	return undefined;
};
