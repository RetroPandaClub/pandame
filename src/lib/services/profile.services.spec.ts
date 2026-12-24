import type { ProfilesDid } from '$declarations';
import * as profilesApi from '$lib/api/profiles.api';
import {
	ensureProfile,
	getProfile,
	loadProfile,
	updateProfile
} from '$lib/services/profile.services';
import { profileStore } from '$lib/stores/profile.store';
import { userStore } from '$lib/stores/user.store';
import { defaultAvatarUrlForPrincipal } from '$lib/utils/avatar.utils';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { identity } = await vi.hoisted(async () => {
	const { Ed25519KeyIdentity } = await import('@icp-sdk/core/identity');
	return { identity: Ed25519KeyIdentity.generate() as Ed25519KeyIdentity };
});

vi.mock('$lib/api/profiles.api');
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: () => Promise.resolve(identity),
	getIdentityOrAnonymous: () => Promise.resolve(identity)
}));

describe('profile.services', () => {
	const owner = identity.getPrincipal();
	const principal = owner.toText();

	const stored = (overrides: Partial<ProfilesDid.Profile> = {}): ProfilesDid.Profile => ({
		owner,
		username: 'ada',
		name: 'Ada',
		surname: '',
		avatar_url: ['data:image/jpeg;base64,AA'],
		created_at: 1n,
		updated_at: 1n,
		version: 3n,
		...overrides
	});

	beforeEach(() => {
		vi.clearAllMocks();
		profileStore.reset();
		userStore.set({ key: principal, owner: principal });
		vi.mocked(profilesApi.setProfile).mockImplementation(({ profile }) =>
			Promise.resolve(stored({ ...profile, version: 4n }))
		);
	});

	it('should give an empty profile to a principal the canister does not know', async () => {
		vi.mocked(profilesApi.getProfile).mockResolvedValue(undefined);

		expect(await getProfile(principal)).toEqual({
			owner: principal,
			username: '',
			name: '',
			surname: ''
		});
	});

	describe('ensureProfile', () => {
		it('should not write a profile that has an avatar', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());

			expect((await ensureProfile(principal)).version).toBe(3n);
			expect(profilesApi.setProfile).not.toHaveBeenCalled();
		});

		it('should create the profile of a new user with the default avatar', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(undefined);

			await ensureProfile(principal);

			expect(profilesApi.setProfile).toHaveBeenCalledWith({
				identity,
				profile: {
					username: '',
					name: '',
					surname: '',
					avatar_url: [defaultAvatarUrlForPrincipal(principal)],
					version: []
				}
			});
		});
	});

	describe('loadProfile', () => {
		it('should drop the profile of a user who left before it arrived', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());

			const pending = loadProfile(principal);
			await loadProfile(undefined);
			await pending;

			expect(get(profileStore)).toBeUndefined();
		});

		it('should not show the profile of the last user while the next one loads', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			profileStore.set({ ...(await getProfile(principal)), owner: '2vxsx-fae' });

			const loading = loadProfile(principal);

			expect(get(profileStore)).toBeUndefined();
			await loading;
			expect(get(profileStore)?.owner).toBe(principal);
		});

		it('should tell when the profile could not be read', async () => {
			vi.spyOn(console, 'error').mockImplementationOnce(() => {});
			vi.mocked(profilesApi.getProfile).mockRejectedValueOnce(new Error('offline'));

			expect(await loadProfile(principal)).toBe(false);
			expect(get(profileStore)).toBeUndefined();

			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			expect(await loadProfile(principal)).toBe(true);
		});

		it('should create the profile of a new user once when two callers ask for it', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(undefined);

			await Promise.all([loadProfile(principal), loadProfile(principal)]);

			expect(profilesApi.setProfile).toHaveBeenCalledOnce();
			expect(get(profileStore)?.version).toBe(4n);
		});

		it('should read again once the first load is done', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());

			await loadProfile(principal);
			await loadProfile(principal);

			expect(profilesApi.getProfile).toHaveBeenCalledTimes(2);
		});

		it('should not bring back the version from before a change', async () => {
			let answer = (_: ProfilesDid.Profile) => {};
			vi.mocked(profilesApi.getProfile)
				.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
				.mockResolvedValueOnce(stored());

			const pending = loadProfile(principal);
			await updateProfile({ name: 'Grace' });
			answer(stored());
			await pending;

			expect(get(profileStore)).toMatchObject({ name: 'Grace', version: 4n });
		});
	});

	describe('updateProfile', () => {
		it('should keep the other fields, send the version read and store the new one', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			profileStore.set(await getProfile(principal));

			await updateProfile({ surname: 'Lovelace' });

			expect(vi.mocked(profilesApi.setProfile).mock.calls[0][0].profile).toMatchObject({
				username: 'ada',
				surname: 'Lovelace',
				version: [3n]
			});
			expect(get(profileStore)).toMatchObject({ surname: 'Lovelace', version: 4n });
		});

		it('should read the profile first when the store has not loaded it yet', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());

			await updateProfile({ name: 'Grace' });

			expect(vi.mocked(profilesApi.setProfile).mock.calls[0][0].profile).toMatchObject({
				username: 'ada',
				name: 'Grace',
				version: [3n]
			});
		});

		it('should not write the fields of one user into the profile of another', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			profileStore.set({ ...(await getProfile(principal)), owner: '2vxsx-fae' });

			await expect(updateProfile({ name: 'Grace' })).rejects.toThrow('user changed');
			expect(profilesApi.setProfile).not.toHaveBeenCalled();
		});

		it('should send a second change with the version the first one got', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			profileStore.set(await getProfile(principal));

			await Promise.all([updateProfile({ name: 'Grace' }), updateProfile({ surname: 'Hopper' })]);

			expect(vi.mocked(profilesApi.setProfile).mock.calls[1][0].profile).toMatchObject({
				name: 'Grace',
				surname: 'Hopper',
				version: [4n]
			});
		});

		it('should still save a change after one that failed', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			profileStore.set(await getProfile(principal));
			vi.mocked(profilesApi.setProfile).mockRejectedValueOnce(new Error('offline'));

			const failed = updateProfile({ name: 'Grace' });
			const saved = updateProfile({ surname: 'Hopper' });

			await expect(failed).rejects.toThrow('offline');
			await saved;

			expect(get(profileStore)).toMatchObject({ name: 'Ada', surname: 'Hopper' });
		});

		it('should drop a waiting change when the user changes', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			const mine = await getProfile(principal);
			profileStore.set(mine);
			vi.mocked(profilesApi.setProfile).mockImplementationOnce(() => {
				profileStore.set({ ...mine, owner: '2vxsx-fae' });
				return Promise.reject(new Error('offline'));
			});

			const [, waiting] = await Promise.allSettled([
				updateProfile({ name: 'Grace' }),
				updateProfile({ surname: 'Hopper' })
			]);

			expect(waiting.status).toBe('rejected');
			expect(profilesApi.setProfile).toHaveBeenCalledOnce();
		});

		it.each([
			{ now: 'signed out', user: null },
			{ now: 'someone else', user: { key: '2vxsx-fae', owner: '2vxsx-fae' } }
		])('should not show a profile saved for a user who has left: $now', async ({ user }) => {
			vi.mocked(profilesApi.getProfile).mockResolvedValue(stored());
			profileStore.set(await getProfile(principal));
			vi.mocked(profilesApi.setProfile).mockImplementationOnce(() => {
				userStore.set(user);
				profileStore.reset();
				return Promise.resolve(stored({ version: 4n }));
			});

			await updateProfile({ name: 'Grace' });

			expect(get(profileStore)).toBeUndefined();
		});

		it('should succeed on the next try after another tab saved first', async () => {
			vi.mocked(profilesApi.getProfile).mockResolvedValueOnce(stored());
			profileStore.set(await getProfile(principal));
			vi.mocked(profilesApi.getProfile).mockResolvedValue(
				stored({ username: 'tab2', version: 8n })
			);
			vi.mocked(profilesApi.setProfile).mockRejectedValueOnce(new Error('stale version'));

			await expect(updateProfile({ name: 'Grace' })).rejects.toThrow('stale version');
			expect(get(profileStore)).toMatchObject({ username: 'tab2', version: 8n });

			await updateProfile({ name: 'Grace' });
			expect(vi.mocked(profilesApi.setProfile).mock.lastCall?.[0].profile).toMatchObject({
				username: 'tab2',
				name: 'Grace',
				version: [8n]
			});
		});

		it('should keep what it shows when the profile cannot be read again either', async () => {
			vi.spyOn(console, 'error').mockImplementationOnce(() => {});
			vi.mocked(profilesApi.getProfile).mockResolvedValueOnce(stored());
			const before = await getProfile(principal);
			profileStore.set(before);
			vi.mocked(profilesApi.setProfile).mockRejectedValue(new Error('offline'));
			vi.mocked(profilesApi.getProfile).mockRejectedValue(new Error('offline'));

			await expect(updateProfile({ name: 'Grace' })).rejects.toThrow('offline');
			expect(get(profileStore)).toBe(before);
		});
	});
});
