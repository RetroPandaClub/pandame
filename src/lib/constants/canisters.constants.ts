import { isNullish } from '@dfinity/utils';
import { Principal } from '@icp-sdk/core/principal';

const viteEnvString = (key: string): string | undefined => {
	if (typeof import.meta === 'undefined') {
		return;
	}

	return (import.meta as ImportMeta & { env?: Record<string, string> }).env?.[key];
};

// Mainnet escrow canister; `npm run dev:setup` overrides via `.env.local`.
const ESCROW_CANISTER_ID_DEFAULT = 'umxj5-niaaa-aaaae-af2sq-cai';

export const ESCROW_CANISTER_ID = Principal.fromText(
	viteEnvString('VITE_ESCROW_CANISTER_ID') ?? ESCROW_CANISTER_ID_DEFAULT
);

/**
 * Resolved on use rather than at module load, and with no fallback. A
 * wrong-but-plausible default (the management canister, say) would send every
 * profile call somewhere harmless-looking and fail at the wire boundary; a
 * module-level throw would take down the whole app, and every test that
 * transitively imports this file, in any environment without the ID.
 *
 * `vite.config.ts` injects it at build time from
 * `.icp/data/mappings/<env>.ids.json`, so a production build carries the real
 * ID. An ID from the mapping wins over one in `.env.local`, which is read only
 * where there is no mapping yet.
 */
export const profilesCanisterId = (): Principal => {
	const canisterId = viteEnvString('VITE_PROFILES_CANISTER_ID');

	if (isNullish(canisterId) || canisterId.length === 0) {
		throw new Error(
			'VITE_PROFILES_CANISTER_ID is not set. Deploy the profiles canister and commit its mapping, or set it in .env.local for local development.'
		);
	}

	return Principal.fromText(canisterId);
};

// Mainnet ICP ledger. A local network has it under the same id, so local
// development needs no override.
const ICP_LEDGER_CANISTER_ID_DEFAULT = 'ryjl3-tyaaa-aaaaa-aaaba-cai';

export const ICP_LEDGER_CANISTER_ID =
	viteEnvString('VITE_ICP_LEDGER_CANISTER_ID') ?? ICP_LEDGER_CANISTER_ID_DEFAULT;

// Test ICP ledger from https://github.com/dfinity/ledger-faucet: a
// mainnet clone of the ICP ledger with a faucet, so deployed builds
// exercise the full escrow + ICRC-2 flow without moving real ICP.
const TESTICP_LEDGER_CANISTER_ID_DEFAULT = 'xafvr-biaaa-aaaai-aql5q-cai';

export const TESTICP_LEDGER_CANISTER_ID =
	viteEnvString('VITE_TESTICP_LEDGER_CANISTER_ID') ?? TESTICP_LEDGER_CANISTER_ID_DEFAULT;
