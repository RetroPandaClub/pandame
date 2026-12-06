import en from '$lib/i18n/en.json';
import { friendlyEscrowError } from '$lib/utils/escrow-error.utils';
import { describe, expect, it } from 'vitest';

type EscrowError = Parameters<typeof friendlyEscrowError>[0];

const t: I18n = { lang: 'en', ...en };

const escrowError = (variant: EscrowError['variant']): EscrowError => ({
	name: 'EscrowCanisterError',
	message: 'Failed to consent_deal',
	op: 'consent_deal',
	variant
});

describe('escrow-error.utils', () => {
	describe('friendlyEscrowError', () => {
		it('should explain an expired deal', () => {
			expect(friendlyEscrowError(escrowError({ Expired: null }), t)).toBe(en.errors.deal_expired);
		});

		it('should fall back to the raw message for an unmapped variant', () => {
			expect(friendlyEscrowError(escrowError({ NotAuthorised: null }), t)).toBe(
				'Failed to consent_deal'
			);
		});
	});
});
