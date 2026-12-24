import en from '$lib/i18n/en.json';
import { friendlyActionError, friendlyEscrowError } from '$lib/utils/escrow-error.utils';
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

		it('should explain a missing claim code', () => {
			expect(friendlyEscrowError(escrowError({ MissingClaimCode: null }), t)).toBe(
				en.errors.missing_claim_code
			);
		});

		it('should explain a wrong claim code', () => {
			expect(friendlyEscrowError(escrowError({ InvalidClaimCode: null }), t)).toBe(
				en.errors.invalid_claim_code
			);
		});

		it('should say which panel sizes are allowed', () => {
			const variant = { PanelSizeOutOfRange: { got: 5, min: 1, max: 3 } };
			const shown = friendlyEscrowError(escrowError(variant), t);

			for (const size of ['5', '1', '3']) {
				expect(shown).toContain(size);
			}
			expect(shown).not.toContain('{');
		});

		it('should show the smallest amount in tokens, or in base units without a token', () => {
			const error = escrowError({ AmountBelowMinimum: { min: 150_000_000n } });
			const token = { ledgerCanisterId: 'aaaaa-aa', symbol: 'ICP', name: 'ICP', decimals: 8 };

			expect(friendlyEscrowError(error, t, token)).toContain('1.5 ICP');
			expect(friendlyEscrowError(error, t)).toContain('150000000');
		});

		it('should fall back to the raw message for an unmapped variant', () => {
			expect(friendlyEscrowError(escrowError({ NotAuthorised: null }), t)).toBe(
				'Failed to consent_deal'
			);
		});
	});

	describe('friendlyActionError', () => {
		it('should give the message of a plain error', () => {
			expect(friendlyActionError(new Error('ledger unavailable'), t)).toBe('ledger unavailable');
		});

		it('should stringify anything else', () => {
			expect(friendlyActionError('boom', t)).toBe('boom');
		});
	});
});
