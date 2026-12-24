import { AuthClientProvider } from '$lib/providers/auth-client.providers';
import { signIn, signOut, syncAuth, watchAuth } from '$lib/services/auth.services';
import { userStore } from '$lib/stores/user.store';
import type { AuthClient } from '@icp-sdk/auth/client';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const HOUR_MS = 3_600_000;

describe('auth.services', () => {
	const provider = AuthClientProvider.getInstance();
	const identity = Ed25519KeyIdentity.generate();
	const key = identity.getPrincipal().toText();

	const authClient = {
		signIn: vi.fn(() => Promise.resolve(identity)),
		logout: vi.fn(() => Promise.resolve())
	};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.useFakeTimers();
		userStore.set(undefined);

		vi.spyOn(provider, 'createAuthClient').mockReturnValue(
			authClient as Partial<AuthClient> as AuthClient
		);
		vi.spyOn(provider, 'loadIdentity').mockResolvedValue(identity);
		vi.spyOn(provider, 'delegationExpirationMs').mockImplementation(() =>
			Promise.resolve(Date.now() + HOUR_MS)
		);
	});

	afterEach(async () => {
		await signOut();
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	describe('signIn', () => {
		it('should put the signed-in principal in the store', async () => {
			await signIn();

			expect(get(userStore)).toEqual({ key, owner: key });
		});

		it('should leave the store alone when the sign-in fails', async () => {
			authClient.signIn.mockRejectedValueOnce(new Error('closed'));

			await expect(signIn()).rejects.toThrow('closed');
			expect(get(userStore)).toBeUndefined();
		});
	});

	describe('signOut', () => {
		it('should clear the stored session and the store', async () => {
			await signIn();
			await signOut();

			expect(authClient.logout).toHaveBeenCalledOnce();
			expect(get(userStore)).toBeNull();
		});
	});

	describe('a sign-out that fails', () => {
		it('should still sign the user out when the session expires', async () => {
			await signIn();
			authClient.logout.mockRejectedValueOnce(new Error('blocked'));
			await expect(signOut()).rejects.toThrow('blocked');

			vi.mocked(provider.loadIdentity).mockResolvedValue(undefined);
			await vi.advanceTimersByTimeAsync(HOUR_MS);

			expect(get(userStore)).toBeNull();
		});
	});

	describe('syncAuth', () => {
		it('should say signed out when there is no session', async () => {
			vi.mocked(provider.loadIdentity).mockResolvedValue(undefined);

			await syncAuth();

			expect(get(userStore)).toBeNull();
		});

		it('should say signed out when the session cannot be read', async () => {
			vi.spyOn(console, 'error').mockImplementation(() => {});
			vi.mocked(provider.loadIdentity).mockRejectedValue(new Error('blocked'));

			await syncAuth();

			expect(get(userStore)).toBeNull();
		});

		it('should sign the user out when the session expires', async () => {
			await syncAuth();
			expect(get(userStore)).toEqual({ key, owner: key });

			vi.mocked(provider.loadIdentity).mockResolvedValue(undefined);
			await vi.advanceTimersByTimeAsync(HOUR_MS);

			expect(get(userStore)).toBeNull();
		});

		it('should keep a session that another tab renewed before the expiry', async () => {
			await syncAuth();
			await vi.advanceTimersByTimeAsync(HOUR_MS);

			expect(get(userStore)).toEqual({ key, owner: key });
			expect(authClient.logout).not.toHaveBeenCalled();
		});
	});

	describe('a read of the session still out', () => {
		let answer: (identity: Ed25519KeyIdentity | undefined) => void;

		beforeEach(() => {
			vi.mocked(provider.loadIdentity).mockImplementationOnce(
				() => new Promise((resolve) => (answer = resolve))
			);
		});

		it('should not undo a sign-in', async () => {
			const late = syncAuth();
			await signIn();
			answer(undefined);
			await late;

			expect(get(userStore)?.key).toBe(key);
		});

		it('should not undo a sign-out', async () => {
			const late = syncAuth();
			await signOut();
			answer(identity);
			await late;

			expect(get(userStore)).toBeNull();
		});
	});

	describe('watchAuth', () => {
		it('should read the session again on focus until it is stopped', async () => {
			const stop = watchAuth();

			window.dispatchEvent(new Event('focus'));
			await vi.advanceTimersByTimeAsync(0);
			expect(provider.loadIdentity).toHaveBeenCalledOnce();

			stop();
			window.dispatchEvent(new Event('focus'));
			await vi.advanceTimersByTimeAsync(0);
			expect(provider.loadIdentity).toHaveBeenCalledOnce();
		});
	});
});
