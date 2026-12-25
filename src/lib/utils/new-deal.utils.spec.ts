import { DealModes } from '$lib/enums/deal-mode';
import { isPayerMissing } from '$lib/utils/new-deal.utils';
import { describe, expect, it } from 'vitest';

describe('new-deal.utils', () => {
	describe('isPayerMissing', () => {
		it('should ask who receives to name the payer', () => {
			expect(isPayerMissing({ mode: DealModes.Receive, counterpartyText: '' })).toBe(true);
			expect(isPayerMissing({ mode: DealModes.Receive, counterpartyText: '  ' })).toBe(true);
			expect(isPayerMissing({ mode: DealModes.Receive, counterpartyText: '2vxsx-fae' })).toBe(
				false
			);
		});

		it('should let who pays leave it out, for a tip', () => {
			expect(isPayerMissing({ mode: DealModes.Pay, counterpartyText: '' })).toBe(false);
		});
	});
});
