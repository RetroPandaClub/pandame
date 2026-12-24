import { EXPIRY_POLICIES } from '$lib/enums/expiry-policy';
import en from '$lib/i18n/en.json';
import type { Deal } from '$lib/types/deal';
import type { Dispute } from '$lib/types/dispute';
import {
	closedAtNs,
	consentOf,
	dealCountdown,
	dealDispute,
	dealTitle,
	dealToken,
	expiryPolicyApplies,
	expiryPolicyCopy,
	expiryPolicyFromName,
	expiryPolicyName,
	isClaimableTip,
	signatureOf,
	waitingFor
	signedAmount
} from '$lib/utils/deal.utils';
import { Principal } from '@icp-sdk/core/principal';
import { describe, expect, it } from 'vitest';

const RECIPIENT = Principal.fromText('2vxsx-fae');
const NOW_NS = 1_000n;
const t: I18n = { lang: 'en', ...en };

const tip = (overrides: Partial<Pick<Deal, 'recipient' | 'status' | 'expires_at_ns'>> = {}) => ({
	recipient: [] as Deal['recipient'],
	status: { Funded: null } as Deal['status'],
	expires_at_ns: NOW_NS + 1n,
	...overrides
});

const dispute = (overrides: Partial<Dispute> = {}): Dispute => ({
	id: 1n,
	deal_id: 7n,
	opened_by: RECIPIENT,
	opened_at_ns: 0n,
	evidence_deadline_ns: 100n,
	voting_deadline_ns: 200n,
	arbitration_fee: 0n,
	phase: { Evidence: null },
	evidence: [],
	panel: [],
	replaced_arbitrators: [],
	payer_withdraw_proposal: [],
	recipient_withdraw_proposal: [],
	outcome: [],
	...overrides
});

describe('deal.utils', () => {
	describe('isClaimableTip', () => {
		it('should be true for a funded tip that has not expired', () => {
			expect(isClaimableTip(tip(), NOW_NS)).toBe(true);
		});

		it('should be false once a recipient is bound, as on a two-party deal', () => {
			expect(isClaimableTip(tip({ recipient: [RECIPIENT] }), NOW_NS)).toBe(false);
		});

		it('should be false on a disputed deal even though it carries a claim code', () => {
			expect(
				isClaimableTip(tip({ recipient: [RECIPIENT], status: { Disputed: null } }), NOW_NS)
			).toBe(false);
		});

		it('should be false when the tip is not funded', () => {
			expect(isClaimableTip(tip({ status: { Created: null } }), NOW_NS)).toBe(false);
			expect(isClaimableTip(tip({ status: { Refunded: null } }), NOW_NS)).toBe(false);
		});

		it('should be false from the expiry on', () => {
			expect(isClaimableTip(tip({ expires_at_ns: NOW_NS }), NOW_NS)).toBe(false);
		});
	});

	describe('dealToken', () => {
		const LEDGER = Principal.fromText('ryjl3-tyaaa-aaaaa-aaaba-cai');
		const deal = {
			token: { symbol: 'ICP', name: 'Internet Computer', decimals: 8 },
			asset: { Icrc: LEDGER }
		};

		it('should take symbol, name and decimals from the snapshot taken at create time', () => {
			expect(dealToken(deal)).toMatchObject({
				symbol: 'ICP',
				name: 'Internet Computer',
				decimals: 8
			});
		});

		it('should take the ledger id from the deal asset', () => {
			expect(dealToken(deal).ledgerCanisterId).toBe(LEDGER.toText());
		});
	});

	describe('signedAmount', () => {
		const deal = { amount: 100_000_000n };

		it('should be negative for the payer, money going out', () => {
			expect(signedAmount(deal, 'payer')).toBe(-100_000_000n);
		});

		it('should be positive for the recipient and for a viewer who is not a party', () => {
			expect(signedAmount(deal, 'recipient')).toBe(100_000_000n);
			expect(signedAmount(deal, 'unknown')).toBe(100_000_000n);
		});
	});

	describe('consentOf and signatureOf', () => {
		const deal: Pick<
			Deal,
			'payer_consent' | 'recipient_consent' | 'payer_signature' | 'recipient_signature'
		> = {
			payer_consent: { Accepted: null },
			recipient_consent: { Pending: null },
			payer_signature: { Yes: null },
			recipient_signature: { Empty: null }
		};

		it('should read the side that is asked for', () => {
			expect(consentOf(deal, 'payer')).toBe('Accepted');
			expect(consentOf(deal, 'recipient')).toBe('Pending');
			expect(signatureOf(deal, 'payer')).toBe('Yes');
			expect(signatureOf(deal, 'recipient')).toBe('Empty');
		});

		it('should give nothing for someone who is not a party', () => {
			expect(consentOf(deal, 'unknown')).toBeUndefined();
			expect(signatureOf(deal, 'unknown')).toBeUndefined();
		});
	});

	describe('closedAtNs', () => {
		const closing = (
			status: Deal['status'],
			overrides: Partial<Pick<Deal, 'settled_at_ns' | 'refunded_at_ns' | 'updated_at_ns'>> = {}
		) => ({
			status,
			settled_at_ns: [] as Deal['settled_at_ns'],
			refunded_at_ns: [] as Deal['refunded_at_ns'],
			updated_at_ns: [30n] as Deal['updated_at_ns'],
			...overrides
		});

		it('should be undefined while the deal is still open, so its countdown shows', () => {
			expect(closedAtNs(closing({ Funded: null }))).toBeUndefined();
			expect(closedAtNs(closing({ Disputed: null }))).toBeUndefined();
		});

		it('should be the settlement time of a settled deal', () => {
			expect(closedAtNs(closing({ Settled: null }, { settled_at_ns: [10n] }))).toBe(10n);
		});

		it('should be the refund time of a refunded deal', () => {
			expect(closedAtNs(closing({ ArbitratedRefunded: null }, { refunded_at_ns: [20n] }))).toBe(
				20n
			);
		});

		it('should fall back to the last update of a deal closed without a payout', () => {
			expect(closedAtNs(closing({ Cancelled: null }))).toBe(30n);
		});
	});

	describe('dealTitle', () => {
		it('should use the title the creator gave the deal', () => {
			expect(dealTitle({ id: 3n, title: ['Demo 1'] }, t)).toBe('Demo 1');
		});

		it('should name an untitled deal by its id', () => {
			expect(dealTitle({ id: 4n, title: [] }, t)).toBe('Deal 4');
		});

		it('should name a deal by its id before it loads', () => {
			expect(dealTitle({ id: 4n }, t)).toBe('Deal 4');
		});
	});

	describe('expiry policy', () => {
		it('should round-trip every policy between its name and its Candid variant', () => {
			for (const name of EXPIRY_POLICIES) {
				expect(expiryPolicyName(expiryPolicyFromName(name))).toBe(name);
			}
		});

		it('should build the Candid variant the canister expects', () => {
			expect(expiryPolicyFromName('RefundToPayer')).toEqual({ RefundToPayer: null });
		});

		it('should give each policy its own title and explanation', () => {
			const copies = EXPIRY_POLICIES.map((name) => expiryPolicyCopy(name, t));

			expect(new Set(copies.map(({ title }) => title)).size).toBe(EXPIRY_POLICIES.length);
			expect(new Set(copies.map(({ description }) => description)).size).toBe(
				EXPIRY_POLICIES.length
			);
			expect(expiryPolicyCopy('OpenDispute', t).title).toBe(en.expiry_policy.dispute_title);
		});

		it('should apply to an open two-party deal', () => {
			expect(expiryPolicyApplies({ recipient: [RECIPIENT], status: { Created: null } })).toBe(true);
			expect(expiryPolicyApplies({ recipient: [RECIPIENT], status: { Funded: null } })).toBe(true);
		});

		it('should not apply to a tip, which refunds the payer at expiry', () => {
			expect(expiryPolicyApplies({ recipient: [], status: { Funded: null } })).toBe(false);
		});

		it('should not apply once a dispute decides the deal', () => {
			expect(expiryPolicyApplies({ recipient: [RECIPIENT], status: { Disputed: null } })).toBe(
				false
			);
		});

		it('should not apply once the deal is closed', () => {
			expect(expiryPolicyApplies({ recipient: [RECIPIENT], status: { Settled: null } })).toBe(
				false
			);
		});
	});
	describe('dealDispute', () => {
		const disputes = [dispute({ id: 1n }), dispute({ id: 2n })];

		it('should find the dispute the deal points to', () => {
			expect(dealDispute({ dispute: [2n] }, disputes)?.id).toBe(2n);
		});

		it('should be undefined for a deal without a dispute', () => {
			expect(dealDispute({ dispute: [] }, disputes)).toBeUndefined();
		});

		it('should be undefined while the disputes are not loaded', () => {
			expect(dealDispute({ dispute: [1n] }, undefined)).toBeUndefined();
		});
	});

	describe('dealCountdown', () => {
		const deal = (status: Deal['status']) => ({ status, expires_at_ns: 500n });

		it('should count down to the deal deadline while the deal is open', () => {
			expect(dealCountdown({ deal: deal({ Funded: null }), dispute: undefined, t })).toEqual({
				label: en.deals.row.expires,
				deadlineNs: 500n
			});
		});

		it('should count down to the evidence deadline on a disputed deal', () => {
			expect(dealCountdown({ deal: deal({ Disputed: null }), dispute: dispute(), t })).toEqual({
				label: en.dispute.field_evidence_deadline,
				deadlineNs: 100n
			});
		});

		it('should count down to the voting deadline once the dispute is voting', () => {
			expect(
				dealCountdown({
					deal: deal({ Disputed: null }),
					dispute: dispute({ phase: { Voting: null } }),
					t
				})
			).toEqual({ label: en.dispute.field_voting_deadline, deadlineNs: 200n });
		});

		it('should not fall back to the deal deadline while the dispute is not loaded', () => {
			expect(
				dealCountdown({ deal: deal({ Disputed: null }), dispute: undefined, t })
			).toBeUndefined();
		});

		it('should count down nothing on a closed deal', () => {
			expect(
				dealCountdown({ deal: deal({ Settled: null }), dispute: undefined, t })
			).toBeUndefined();
		});
	});

	describe('waitingFor', () => {
		const signed = (payer: 'Yes' | 'No' | 'Empty', recipient: 'Yes' | 'No' | 'Empty') => ({
			status: { Funded: null } as Deal['status'],
			expires_at_ns: NOW_NS + 1n,
			payer_signature: { [payer]: null } as Deal['payer_signature'],
			recipient_signature: { [recipient]: null } as Deal['recipient_signature']
		});

		it('should name the party that has not signed', () => {
			expect(waitingFor(signed('Yes', 'Empty'), NOW_NS)).toBe('recipient');
			expect(waitingFor(signed('Empty', 'No'), NOW_NS)).toBe('payer');
		});

		it('should wait for nobody when both signed, none did, or the deal expired', () => {
			expect(waitingFor(signed('Yes', 'Yes'), NOW_NS)).toBeUndefined();
			expect(waitingFor(signed('Empty', 'Empty'), NOW_NS)).toBeUndefined();
			expect(waitingFor(signed('No', 'Empty'), NOW_NS + 1n)).toBeUndefined();
		});
	});
});
