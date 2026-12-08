import type { CanisterIdText } from '$lib/types/canister';

/** A ledger the app settles in. Its canister id is the only constant. */
export interface TokenLedger {
	ledgerCanisterId: CanisterIdText;
}

/**
 * A token as its ledger describes it. Symbol, name and decimals belong to
 * the ledger and can change, so they are read from it (`icrc1_metadata`),
 * never written in this repository.
 */
export interface Token extends TokenLedger {
	symbol: string;
	name: string;
	decimals: number;
}
