import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { SETTLEMENT_LEDGER } from '$lib/constants/tokens.constants';
import { getIdentityOrAnonymous, safeGetIdentityOnce } from '$lib/services/identity.services';
import { tokensStore } from '$lib/stores/tokens.store';
import type { TokenLedger } from '$lib/types/token';
import { mapTokenMetadata } from '@icp-sdk/canisters/ledger/icrc';

/**
 * Fetch the caller's balance on the given ledger (defaults to the active
 * settlement ledger — see `SETTLEMENT_LEDGER`). Subaccount-less account:
 * Internet Identity always uses the principal's default subaccount in
 * this app.
 */
export const myBalance = async ({
	token = SETTLEMENT_LEDGER
}: { token?: TokenLedger } = {}): Promise<bigint> => {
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
	token = SETTLEMENT_LEDGER
}: { token?: TokenLedger } = {}): Promise<bigint> =>
	await ledgerApi.transactionFee({
		identity: await getIdentityOrAnonymous(),
		ledgerCanisterId: token.ledgerCanisterId
	});

/**
 * Reads the token's symbol, name and decimals from its ledger
 * (`icrc1_metadata`) into `tokensStore`. They belong to the ledger and
 * can change, so they are never copied into this repository. Public:
 * anyone may read them, signed in or not.
 */
export const loadToken = async ({ token }: { token: TokenLedger }): Promise<void> => {
	const response = await ledgerApi.metadata({
		identity: await getIdentityOrAnonymous(),
		ledgerCanisterId: token.ledgerCanisterId
	});
	const metadata = mapTokenMetadata(response);

	if (metadata === undefined) {
		throw new Error(`Ledger ${token.ledgerCanisterId} returned incomplete metadata`);
	}

	tokensStore.upsert({
		ledgerCanisterId: token.ledgerCanisterId,
		symbol: metadata.symbol,
		name: metadata.name,
		decimals: metadata.decimals
	});
};
