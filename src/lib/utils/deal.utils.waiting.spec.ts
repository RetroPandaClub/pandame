import type { Deal } from '$lib/types/deal';
import { expiryPolicyApplies, waitingFor } from '$lib/utils/deal.utils';
import { Principal } from '@icp-sdk/core/principal';
import { describe, expect, it } from 'vitest';

const NOW_NS = 1_000n;

describe('deal.utils: waitingFor', () => {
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

describe('expiryPolicyApplies', () => {
	const RECIPIENT = Principal.anonymous();
	const EXPIRY_NS = 1_000n;
	const applies = (
		status: Deal['status'],
		{
			nowNs = EXPIRY_NS - 1n,
			recipient = [RECIPIENT]
		}: { nowNs?: bigint; recipient?: Deal['recipient'] } = {}
	) => expiryPolicyApplies({ status, recipient, expires_at_ns: EXPIRY_NS }, nowNs);

	it('should apply to an open two-party deal', () => {
		expect(applies({ Created: null })).toBe(true);
		expect(applies({ Funded: null })).toBe(true);
	});

	it('should still apply to a funded deal past its expiry, but not to one never accepted', () => {
		expect(applies({ Funded: null }, { nowNs: EXPIRY_NS })).toBe(true);
		expect(applies({ Created: null }, { nowNs: EXPIRY_NS })).toBe(false);
	});

	it('should not apply to a tip, which refunds the payer at expiry', () => {
		expect(applies({ Funded: null }, { recipient: [] })).toBe(false);
	});

	it('should not apply once a dispute decides the deal, or once it is closed', () => {
		expect(applies({ Disputed: null })).toBe(false);
		expect(applies({ Settled: null })).toBe(false);
	});
});
