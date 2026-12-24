import { AuthClientProvider } from '$lib/providers/auth-client.providers';
import { KEY_STORAGE_DELEGATION, KEY_STORAGE_KEY } from '@icp-sdk/auth/client';
import { DelegationChain, Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Stands in for IndexedDB, which every tab of the app shares.
const { stored } = vi.hoisted(() => ({ stored: new Map<string, string>() }));

vi.mock('@icp-sdk/auth/client', async (importOriginal) => ({
	...(await importOriginal<typeof import('@icp-sdk/auth/client')>()),
	IdbStorage: class {
		get = (key: string) => Promise.resolve(stored.get(key) ?? null);
		set = (key: string, value: string) => Promise.resolve(void stored.set(key, value));
		remove = (key: string) => Promise.resolve(void stored.delete(key));
	}
}));

const HOUR_MS = 3_600_000;

describe('auth-client.providers', () => {
	const provider = AuthClientProvider.getInstance();

	const storeSession = async (expiresAt: number): Promise<Ed25519KeyIdentity> => {
		const session = Ed25519KeyIdentity.generate();
		const chain = await DelegationChain.create(
			Ed25519KeyIdentity.generate(),
			session.getPublicKey(),
			new Date(expiresAt)
		);

		stored.set(KEY_STORAGE_KEY, JSON.stringify(session.toJSON()));
		stored.set(KEY_STORAGE_DELEGATION, JSON.stringify(chain.toJSON()));

		return session;
	};

	beforeEach(() => {
		stored.clear();
	});

	describe('loadIdentity', () => {
		it('should give no identity when nothing is stored', async () => {
			await expect(provider.loadIdentity()).resolves.toBeUndefined();
		});

		it('should give no identity once the delegation has expired', async () => {
			await storeSession(Date.now() - HOUR_MS);

			await expect(provider.loadIdentity()).resolves.toBeUndefined();
		});

		it('should give no identity while a sign-in has stored its delegation but not yet its key', async () => {
			await storeSession(Date.now() + HOUR_MS);
			stored.delete(KEY_STORAGE_KEY);

			await expect(provider.loadIdentity()).resolves.toBeUndefined();
		});

		it('should follow a sign-in made in another tab', async () => {
			await storeSession(Date.now() + HOUR_MS);
			const before = await provider.loadIdentity();

			await storeSession(Date.now() + 2 * HOUR_MS);
			const after = await provider.loadIdentity();

			expect(before).toBeDefined();
			expect(after?.getPrincipal().toText()).not.toBe(before?.getPrincipal().toText());
		});
	});

	describe('delegationExpirationMs', () => {
		it('should give the expiry in milliseconds', async () => {
			const expiresAt = Date.now() + HOUR_MS;
			await storeSession(expiresAt);

			await expect(provider.delegationExpirationMs()).resolves.toBe(expiresAt);
		});

		it('should give nothing when signed out', async () => {
			await expect(provider.delegationExpirationMs()).resolves.toBeUndefined();
		});
	});
});
