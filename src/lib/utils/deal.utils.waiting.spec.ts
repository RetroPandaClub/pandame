import type { Deal } from '$lib/types/deal';
import { waitingFor } from '$lib/utils/deal.utils';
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
