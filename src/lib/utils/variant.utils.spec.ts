import { variantKey } from '$lib/utils/variant.utils';
import { describe, expect, it } from 'vitest';

describe('variant.utils', () => {
	it('should name the variant, whatever it carries', () => {
		expect(variantKey({ Funded: null })).toBe('Funded');
		expect(variantKey({ Settled: { cc: 3 } })).toBe('Settled');
	});
});
