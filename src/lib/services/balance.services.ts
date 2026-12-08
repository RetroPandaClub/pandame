import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { SETTLEMENT_TOKEN } from '$lib/constants/tokens.constants';
import { getIdentityOrAnonymous, safeGetIdentityOnce } from '$lib/services/identity.services';
import type { Token } from '$lib/types/token';

/**
 * Fetch the caller's balance on the given token's ledger (defaults to
 * the active settlement token — see `SETTLEMENT_TOKEN`). Subaccount-less
 * account: Internet Identity always uses the principal's default
 * subaccount in this app.
 */
export const myBalance = async ({
	token = SETTLEMENT_TOKEN
}: { token?: Token } = {}): Promise<bigint> => {
	const identity = await safeGetIdentityOnce();

	return await ledgerApi.balance({
		identity,
		ledgerCanisterId: token.ledgerCanisterId,
		account: { owner: identity.getPrincipal() }
	});
};

/**
 * The token's transfer fee, read from its ledger. The fee belongs to the
 * ledger and can change, so it is never copied into this repository.
 * Public: anyone may read it, signed in or not.
 */
export const ledgerFee = async ({
	token = SETTLEMENT_TOKEN
}: { token?: Token } = {}): Promise<bigint> =>
	await ledgerApi.transactionFee({
		identity: await getIdentityOrAnonymous(),
		ledgerCanisterId: token.ledgerCanisterId
	});
