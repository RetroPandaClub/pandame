import type { ProfilesDid } from '$declarations';
import { getProfile as getProfileApi, setProfile } from '$lib/api/profiles.api';
import { getIdentityOrAnonymous, safeGetIdentityOnce } from '$lib/services/identity.services';
import { profileStore } from '$lib/stores/profile.store';
import { emptyProfile, type UserProfile } from '$lib/types/profile';
import { defaultAvatarUrlForPrincipal } from '$lib/utils/avatar.utils';
import { fromNullable, isNullish, nonNullish, toNullable } from '@dfinity/utils';
import { Principal } from '@icp-sdk/core/principal';
import { get } from 'svelte/store';

/**
 * Profiles live in the profiles canister, which replaced the satellite's
 * `profiles` Datastore collection. Reads are public, so they go through the
 * anonymous identity when signed out; writes are owner-only and the canister
 * derives the owner from the caller.
 */

const toUserProfile = (profile: ProfilesDid.Profile): UserProfile => ({
	owner: profile.owner.toText(),
	username: profile.username,
	name: profile.name,
	surname: profile.surname,
	avatar_url: fromNullable(profile.avatar_url),
	version: profile.version
});

// Returns an empty shell (no remote write) for unknown principals so the caller
// can render placeholders without a null-check.
export const getProfile = async (principal: string): Promise<UserProfile> => {
	const existing = await getProfileApi({
		identity: await getIdentityOrAnonymous(),
		owner: Principal.fromText(principal),
		certified: false
	});

	return nonNullish(existing) ? toUserProfile(existing) : emptyProfile(principal);
};

/**
 * Writes the signed-in user's own profile.
 *
 * `version` is the optimistic-concurrency token: it must be the version the
 * profile was last read at, or `undefined` to create it. Keying by caller stops
 * one *user* clobbering another's profile, but not one of their own tabs
 * clobbering the other: that is what this guards.
 */
export const upsertProfile = async (profile: UserProfile): Promise<UserProfile> => {
	const identity = await safeGetIdentityOnce();

	// The canister writes the caller's profile whatever `owner` says, so after a
	// change of user these fields would land in the account of the new one.
	if (identity.getPrincipal().toText() !== profile.owner) {
		throw new Error('The signed-in user changed before the profile was saved');
	}

	const saved = await setProfile({
		identity,
		profile: {
			username: profile.username,
			name: profile.name,
			surname: profile.surname,
			avatar_url: toNullable(profile.avatar_url),
			version: toNullable(profile.version)
		}
	});

	return toUserProfile(saved);
};

// Changes some fields of the signed-in user's profile, on top of what the store
// holds, and puts the saved profile (with its new version) back in the store.
export const updateProfile = async (
	changes: Partial<Pick<UserProfile, 'username' | 'name' | 'surname' | 'avatar_url'>>
): Promise<void> => {
	const identity = await safeGetIdentityOnce();
	// Until the first load is done the store is empty, but the profile may exist:
	// writing without its version would be refused.
	const current = get(profileStore) ?? (await getProfile(identity.getPrincipal().toText()));

	profileStore.set(await upsertProfile({ ...current, ...changes }));
};

// First-load-on-sign-in path: guarantees a deterministic DiceBear `avatar_url`
// so every user has a stable default without leaking the raw principal to the
// image host.
export const ensureProfile = async (principal: string): Promise<UserProfile> => {
	const profile = await getProfile(principal);

	const hasAvatar = nonNullish(profile.avatar_url) && profile.avatar_url.length > 0;

	if (hasAvatar) {
		return profile;
	}

	return await upsertProfile({
		...profile,
		avatar_url: defaultAvatarUrlForPrincipal(principal)
	});
};

export const profileIsEmpty = (profile: UserProfile): boolean =>
	isNullish(profile.username) || profile.username.length === 0;
