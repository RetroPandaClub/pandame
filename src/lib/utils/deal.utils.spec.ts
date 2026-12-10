import type { Deal } from '$lib/types/deal';
import { isClaimableTip, signedAmount } from '$lib/utils/deal.utils';
import { Principal } from '@icp-sdk/core/principal';
import { describe, expect, it } from 'vitest';

const RECIPIENT = Principal.fromText('2vxsx-fae');
const NOW_NS = 1_000n;

const tip = (overrides: Partial<Pick<Deal, 'recipient' | 'status' | 'expires_at_ns'>> = {}) => ({
	recipient: [] as Deal['recipient'],
	status: { Funded: null } as Deal['status'],
	expires_at_ns: NOW_NS + 1n,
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
});
