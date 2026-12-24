import { AuthClientProvider } from '$lib/providers/auth-client.providers';
import { getIdentityOrGuest } from '$lib/services/identity.services';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const loadIdentity = vi.fn();

vi.mock('$lib/providers/auth-client.providers', () => ({
	AuthClientProvider: { getInstance: vi.fn() }
}));

describe('identity.services', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(AuthClientProvider.getInstance).mockReturnValue({
			loadIdentity
		} as Partial<AuthClientProvider> as AuthClientProvider);
	});

	describe('getIdentityOrGuest', () => {
		it('should use the identity of a signed-in user', async () => {
			const identity = Ed25519KeyIdentity.generate();
			loadIdentity.mockResolvedValue(identity);

			await expect(getIdentityOrGuest()).resolves.toBe(identity);
		});

		it('should not be anonymous when signed out', async () => {
			loadIdentity.mockResolvedValue(undefined);

			const guest = await getIdentityOrGuest();

			expect(guest.getPrincipal().isAnonymous()).toBe(false);
		});

		it('should keep the same guest for the whole page load', async () => {
			loadIdentity.mockResolvedValue(undefined);

			await expect(getIdentityOrGuest()).resolves.toBe(await getIdentityOrGuest());
		});
	});
});
