import type { CanisterIdText } from '$lib/types/canister';

/** The signed-in user: only the identity, resolved from the delegation. */
export interface User {
	key: CanisterIdText;
	owner: CanisterIdText;
}

export type UserOption = User | undefined | null;
