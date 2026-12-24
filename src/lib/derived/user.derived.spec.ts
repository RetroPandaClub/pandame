import { userPrincipal, userPrincipalShort, userSignedIn } from '$lib/derived/user.derived';
import { userStore } from '$lib/stores/user.store';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';

const key = 'ryjl3-tyaaa-aaaaa-aaaba-cai';

describe('user.derived', () => {
	beforeEach(() => {
		userStore.set(undefined);
	});

	it('should follow the user who signs in and out', () => {
		userStore.set({ key, owner: key });

		expect(get(userSignedIn)).toBe(true);
		expect(get(userPrincipal)?.toText()).toBe(key);
		expect(get(userPrincipalShort)).toBe('ryjl3…a-cai');

		userStore.set(null);

		expect(get(userSignedIn)).toBe(false);
		expect(get(userPrincipal)).toBeUndefined();
		expect(get(userPrincipalShort)).toBe('');
	});

	it('should give no principal for a key that is not one', () => {
		userStore.set({ key: 'not a principal', owner: 'not a principal' });

		expect(get(userPrincipal)).toBeUndefined();
	});
});
