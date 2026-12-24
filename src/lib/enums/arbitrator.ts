/**
 * Arbitrator lifecycle status mirrored from the canister's
 * `ArbitratorStatus` Candid variant. Keep this in sync with
 * `$declarations/escrow/escrow.d.ts`.
 */
export const ArbitratorStatuses = {
	Active: 'Active',
	Suspended: 'Suspended',
	Deregistered: 'Deregistered'
} as const;

export type ArbitratorStatusName = (typeof ArbitratorStatuses)[keyof typeof ArbitratorStatuses];
