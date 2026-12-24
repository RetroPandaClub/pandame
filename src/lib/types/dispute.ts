import type { EscrowDid } from '$declarations';

/**
 * Re-exports of the canister's dispute types: keep app code free of
 * `$declarations` imports outside `$lib/{api,canisters}/`.
 */
export type Dispute = EscrowDid.DisputeView;
export type DisputeTally = EscrowDid.DisputeTally;
export type DisputeOutcome = EscrowDid.DisputeOutcome;
export type DisputePhase = EscrowDid.DisputePhase;
export type Vote = EscrowDid.Vote;
export type Evidence = EscrowDid.Evidence;
