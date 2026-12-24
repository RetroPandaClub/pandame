import type { CanisterOptions } from '@dfinity/utils';
import type { Principal } from '@icp-sdk/core/principal';

/** A canister ID or a principal, as text. */
export type CanisterIdText = string;

export interface CreateCanisterOptions<T> extends Omit<CanisterOptions<T>, 'canisterId'> {
	canisterId: Principal;
}
