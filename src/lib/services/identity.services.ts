import { AuthClientProvider } from '$lib/providers/auth-client.providers';
import { isNullish } from '@dfinity/utils';
import { AnonymousIdentity, type Identity } from '@icp-sdk/core/agent';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';

export const getIdentity = async (): Promise<Identity | undefined> =>
	await AuthClientProvider.getInstance().loadIdentity();

// Use for public reads where signed-out callers must still go through.
export const getIdentityOrAnonymous = async (): Promise<Identity> =>
	(await getIdentity()) ?? new AnonymousIdentity();

// One per page load: the agent cache keeps an agent for every identity it sees.
let guest: Identity | undefined;

// For reads the canister refuses to the anonymous principal but owes to anyone
// who holds the right code. The key lives in memory only and owns nothing.
export const getIdentityOrGuest = async (): Promise<Identity> =>
	(await getIdentity()) ?? (guest ??= Ed25519KeyIdentity.generate());

// Throws if not signed in; call from authenticated paths only.
export const safeGetIdentityOnce = async (): Promise<Identity> => {
	const identity = await getIdentity();

	if (isNullish(identity)) {
		throw new Error('Not authenticated');
	}

	return identity;
};
