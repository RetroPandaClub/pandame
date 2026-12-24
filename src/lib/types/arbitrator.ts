import type { EscrowDid } from '$declarations';

// Re-exported because components and routes may not import `$declarations`.
export type Arbitrator = EscrowDid.ArbitratorProfile;
export type ArbitratorStatus = EscrowDid.ArbitratorStatus;
