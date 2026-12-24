import {
	ICP_LEDGER_CANISTER_ID,
	TESTICP_LEDGER_CANISTER_ID
} from '$lib/constants/canisters.constants';
import type { TokenLedger } from '$lib/types/token';

/**
 * The genuine ICP ledger. Imported directly only by specs; production
 * code reaches for {@link SETTLEMENT_LEDGER} instead so deployed builds
 * don't trade real ICP through escrow.
 */
export const ICP_LEDGER: TokenLedger = { ledgerCanisterId: ICP_LEDGER_CANISTER_ID };

/**
 * TESTICP: faucet-minted clone of ICP.
 * See `TESTICP_LEDGER_CANISTER_ID` for the upstream faucet repo.
 */
export const TESTICP_LEDGER: TokenLedger = { ledgerCanisterId: TESTICP_LEDGER_CANISTER_ID };

/**
 * Default settlement ledger for v1 escrow deals. Resolves to
 * {@link ICP_LEDGER} under `vite dev` / `vitest` (a local network has the
 * ICP ledger under its mainnet id, so dev and tests see real ICP shapes)
 * and to {@link TESTICP_LEDGER} in any built artifact, so a deployed app
 * can't move real ICP.
 */
export const SETTLEMENT_LEDGER: TokenLedger = import.meta.env.DEV ? ICP_LEDGER : TESTICP_LEDGER;

/**
 * Ledgers supported as escrow settlement assets, in display order. Their
 * symbol, name and decimals come from `tokensStore`.
 */
export const SUPPORTED_LEDGERS: readonly TokenLedger[] = [SETTLEMENT_LEDGER];
