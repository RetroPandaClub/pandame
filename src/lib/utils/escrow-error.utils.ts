import { EscrowCanisterError } from '$lib/canisters/escrow.canister';
import type { Token } from '$lib/types/token';
import { formatTokenAmount } from '$lib/utils/format.utils';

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

	if ('DisputeReserveRequired' in v) {
		return t.errors.dispute_reserve_required;
	}

	if ('CreationFeeRequired' in v) {
		return t.errors.creation_fee_required;
	}

	if ('Expired' in v) {
		return t.errors.deal_expired;
	}

	if ('UnsupportedAsset' in v) {
		return t.errors.unsupported_asset;
	}

	if ('MissingClaimCode' in v) {
		return t.errors.missing_claim_code;
	}

	if ('InvalidClaimCode' in v) {
		return t.errors.invalid_claim_code;
	}

	return error.message;
};

// The canister answers a claim of a tip that is already settled with the deal, not
// with an error, whoever asks: only the recipient on it says who was paid.
export class TipAlreadyClaimedError extends Error {
	constructor() {
		super('The tip was claimed by someone else');
		this.name = 'TipAlreadyClaimedError';
	}
}

// What a failed escrow action shows: the mapped copy for an escrow
// error, the raw message for anything else.
export const friendlyActionError = (err: unknown, t: I18n, token?: Token): string => {
	if (err instanceof EscrowCanisterError) {
		return friendlyEscrowError(err, t, token);
	}

	if (err instanceof TipAlreadyClaimedError) {
		return t.errors.already_claimed;
	}

	return err instanceof Error ? err.message : String(err);
};
