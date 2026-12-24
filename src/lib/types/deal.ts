import type { EscrowDid } from '$declarations';

// Re-exported because components and routes may not import `$declarations`.
export type Deal = EscrowDid.DealView;
export type ClaimableDeal = EscrowDid.ClaimableDealView;

export type DealError = EscrowDid.EscrowError;
export type FeeSchedule = EscrowDid.FeesView;
export type ExpiryPolicy = EscrowDid.ExpiryPolicy;

export type DealStatusKey = keyof EscrowDid.DealStatus;
export type ConsentKey = keyof EscrowDid.Consent;
export type SignatureKey = keyof EscrowDid.Signature;

// `unknown` covers callers who aren't a party (e.g. an arbitrator of its dispute).
export type DealSide = 'payer' | 'recipient' | 'unknown';

// `settled` / `refunded` collapse their `Arbitrated…` counterparts:
// the user shouldn't have to know how the deal reached its terminal state.
export type DealFilter = 'all' | 'active' | 'settled' | 'refunded' | 'cancelled' | 'disputed';
