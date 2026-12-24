import type { UserProfile } from '$lib/types/profile';
import { writable, type Readable } from 'svelte/store';

interface ProfileStore extends Readable<UserProfile | undefined> {
	set: (profile: UserProfile) => void;
	reset: () => void;
}

const initProfile = (): ProfileStore => {
	const { subscribe, set } = writable<UserProfile | undefined>(undefined);

	return {
		subscribe,
		set,
		reset: () => set(undefined)
	};
};

/** The signed-in user's profile. `undefined` until the first `getProfile` call resolves. */
export const profileStore = initProfile();
