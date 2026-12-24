import { EscrowCanisterError } from '$lib/canisters/escrow.canister';
import type { Token } from '$lib/types/token';
import { formatTokenAmount } from '$lib/utils/format.utils';

// Variants whose copy needs nothing from the payload.
const PLAIN_COPY = {
	NotFound: 'deal_not_found',
	NotAuthorised: 'not_your_deal',
	DisputeReserveRequired: 'dispute_reserve_required',
	CreationFeeRequired: 'creation_fee_required',
	Expired: 'deal_expired',
	UnsupportedAsset: 'unsupported_asset',
	MissingClaimCode: 'missing_claim_code',
	InvalidClaimCode: 'invalid_claim_code'
} as const satisfies Record<string, keyof I18n['errors']>;

// Falls back to `err.message` so a new variant still surfaces: adding
// one will compile but render the raw payload until a mapping is added.
export const friendlyEscrowError = (error: EscrowCanisterError, t: I18n, token?: Token): string => {
	const v = error.variant;

	if ('PanelSizeOutOfRange' in v) {
		return t.errors.panel_size_out_of_range
			.replace('{got}', String(v.PanelSizeOutOfRange.got))
			.replace('{min}', String(v.PanelSizeOutOfRange.min))
			.replace('{max}', String(v.PanelSizeOutOfRange.max));
	}

	if ('AmountBelowMinimum' in v) {
		return t.errors.amount_below_minimum.replace(
			'{min}',
			token === undefined
				? String(v.AmountBelowMinimum.min)
				: formatTokenAmount(v.AmountBelowMinimum.min, token)
		);
	}

	for (const [variant, key] of Object.entries(PLAIN_COPY)) {
		if (variant in v) {
			return t.errors[key];
		}
	}

	return error.message;
};

// What a failed escrow action shows: the mapped copy for an escrow
// error, the raw message for anything else.
export const friendlyActionError = (err: unknown, t: I18n, token?: Token): string => {
	if (err instanceof EscrowCanisterError) {
		return friendlyEscrowError(err, t, token);
	}

	return err instanceof Error ? err.message : String(err);
};
