import type { ProfilesDid } from '$declarations';
import { getProfile as getProfileApi, setProfile } from '$lib/api/profiles.api';
import { getIdentityOrAnonymous, safeGetIdentityOnce } from '$lib/services/identity.services';
import { profileStore } from '$lib/stores/profile.store';
import { userStore } from '$lib/stores/user.store';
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

let loading: { principal: string; done: Promise<boolean> } | undefined;

/**
 * Keeps `profileStore` on the profile of `principal`, `undefined` when signed out.
 *
 * Only the latest call lands, so a late answer cannot show the profile of a
 * user who has left. A second call for the same user joins the first: for a
 * new user both would try to create the profile, and one would be refused.
 *
 * Answers whether the profile could be read, so a page can say when it was not.
 */
export const loadProfile = async (principal: string | undefined): Promise<boolean> => {
	if (principal === undefined) {
		loading = undefined;
		profileStore.reset();
		return true;
	}

	if (get(profileStore)?.owner !== principal) {
		profileStore.reset();
	}

	if (loading?.principal === principal) {
		return await loading.done;
	}

	const load = async () => {
		try {
			const profile = await ensureProfile(principal);

			if (loading === current) {
				profileStore.set(profile);
			}

			return true;
		} catch (err) {
			console.error('Failed to load the profile:', err);

			return false;
		} finally {
			if (loading === current) {
				loading = undefined;
			}
		}
	};

	const current = { principal, done: Promise.resolve(true) };
	loading = current;
	current.done = load();

	return await current.done;
};

type ProfileChanges = Partial<Pick<UserProfile, 'username' | 'name' | 'surname' | 'avatar_url'>>;

// After a refused write: another tab may have saved first, or the reply was
// lost. Without the new version every further try would be refused too.
const refreshProfile = async (owner: string): Promise<void> => {
	try {
		const fresh = await getProfile(owner);

		if (get(profileStore)?.owner === owner) {
			profileStore.set(fresh);
		}
	} catch (err) {
		console.error('Failed to read the profile again:', err);
	}
};

const writeChanges = async ({
	owner,
	changes
}: {
	owner: string;
	changes: ProfileChanges;
}): Promise<void> => {
	// Until the first load is done the store is empty, but the profile may exist:
	// writing without its version would be refused.
	const current = get(profileStore) ?? (await getProfile(owner));

	// The user may change while a write waits its turn: what one typed must not
	// land in the profile of the next.
	if (current.owner !== owner) {
		throw new Error('The signed-in user changed before the profile was saved');
	}

	const saved = await upsertProfile({ ...current, ...changes }).catch(async (err: unknown) => {
		await refreshProfile(owner);
		throw err;
	});

	// Saved for a user who has left: the store is empty, or belongs to the next one.
	if (get(userStore)?.key !== owner) {
		return;
	}

	// A read that started before this write would bring the old version back.
	loading = undefined;
	profileStore.set(saved);
};

let lastWrite: Promise<void> = Promise.resolve();

/**
 * Changes some fields of the signed-in user's profile, on top of what the store
 * holds, and puts the saved profile (with its new version) back in the store.
 *
 * One write at a time: two at once would send the same version, and the
 * canister would refuse the second.
 */
export const updateProfile = async (changes: ProfileChanges): Promise<void> => {
	const owner = (await safeGetIdentityOnce()).getPrincipal().toText();

	const write = lastWrite.then(() => writeChanges({ owner, changes }));
	lastWrite = write.catch(() => undefined);

	await write;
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
