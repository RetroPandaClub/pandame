import { profileDisplayName } from '$lib/derived/profile.derived';
import { profileStore } from '$lib/stores/profile.store';
import { emptyProfile } from '$lib/types/profile';
import { shortPrincipal } from '$lib/utils/format.utils';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';

const OWNER = 'ryjl3-tyaaa-aaaaa-aaaba-cai';

describe('profile.derived', () => {
	const nameOf = (fields: { name?: string; surname?: string; username?: string }) => {
		profileStore.set({ ...emptyProfile(OWNER), ...fields });

		return get(profileDisplayName);
	};

	beforeEach(() => profileStore.reset());

	it('should be empty until the profile loads', () => {
		expect(get(profileDisplayName)).toBe('');
	});

	it('should prefer the name, then the username, then the principal', () => {
		expect(nameOf({ name: 'Ada', surname: 'Lovelace', username: 'ada' })).toBe('Ada Lovelace');
		expect(nameOf({ surname: 'Lovelace', username: 'ada' })).toBe('Lovelace');
		expect(nameOf({ name: ' ', username: 'ada' })).toBe('ada');
		expect(nameOf({})).toBe(shortPrincipal(OWNER));
	});
});
