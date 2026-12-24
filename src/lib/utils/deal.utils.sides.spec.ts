import type { Deal } from '$lib/types/deal';
import { dealStatus, isExpired, isTerminal, sideOf } from '$lib/utils/deal.utils';
import { Principal } from '@icp-sdk/core/principal';
import { describe, expect, it } from 'vitest';

const RECIPIENT = Principal.fromText('2vxsx-fae');

describe('deal.utils: whose deal it is, and whether it is over', () => {
	describe('sideOf', () => {
		const payer = Principal.fromText('ryjl3-tyaaa-aaaaa-aaaba-cai');
		const deal: Pick<Deal, 'payer' | 'recipient'> = { payer: [payer], recipient: [RECIPIENT] };

		it('should tell the two parties apart', () => {
			expect(sideOf(deal, payer)).toBe('payer');
			expect(sideOf(deal, RECIPIENT)).toBe('recipient');
		});

		it('should know nobody else', () => {
			expect(sideOf(deal, Principal.fromText('aaaaa-aa'))).toBe('unknown');
			expect(sideOf(deal, undefined)).toBe('unknown');
			expect(sideOf({ payer: [], recipient: [] }, payer)).toBe('unknown');
		});
	});

	describe('isExpired and isTerminal', () => {
		it('should expire a deal at its deadline, not after it', () => {
			expect(isExpired({ expires_at_ns: 5n }, 4n)).toBe(false);
			expect(isExpired({ expires_at_ns: 5n }, 5n)).toBe(true);
		});

		it('should leave open the deals that can still change', () => {
			expect(isTerminal(dealStatus({ status: { Funded: null } }))).toBe(false);
			expect(isTerminal(dealStatus({ status: { Disputed: null } }))).toBe(false);
			expect(isTerminal(dealStatus({ status: { Aborted: null } }))).toBe(true);
		});
	});
});
