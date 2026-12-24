import type { CanisterIdText } from '$lib/types/canister';

// `avatar_url` holds the image itself (a small JPEG data URL) or a DiceBear
// address, so showing a profile takes one read; `fileToAvatarDataUrl` keeps
// it under the size the canister accepts.
export interface UserProfile {
	owner: CanisterIdText;
	username: string;
	name: string;
	surname: string;
	avatar_url?: string;
	/**
	 * The version this profile was read at, echoed back on write so a stale
	 * save is rejected rather than silently overwriting a newer one.
	 * `undefined` when the profile does not exist in the canister yet.
	 */
	version?: bigint;
}

// `avatar_url` is intentionally undefined here; `ensureProfile` is
// the single place that materialises and persists the default.
export const emptyProfile = (owner: CanisterIdText): UserProfile => ({
	owner,
	username: '',
	name: '',
	surname: ''
});
