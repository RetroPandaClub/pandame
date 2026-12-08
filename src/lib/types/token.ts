import type { CanisterIdText } from '$lib/types/canister';

export interface Token {
	symbol: string;
	name: string;
	decimals: number;
	ledgerCanisterId: CanisterIdText;
}
