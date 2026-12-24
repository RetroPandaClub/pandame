import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import { ensureArbitrator, listAllArbitrators } from '$lib/services/arbitrator.services';
import { arbitratorStore } from '$lib/stores/arbitrator.store';
import { ESCROW_LIST_PAGE_SIZE } from '$lib/utils/pagination.utils';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { Principal } from '@icp-sdk/core/principal';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate()))
}));

describe('arbitrator.services', () => {
	const arbitrator = { disputes_voted: 1 } as EscrowDid.ArbitratorProfile;

	beforeEach(() => {
		vi.clearAllMocks();
		arbitratorStore.reset();
	});

	describe('listAllArbitrators', () => {
		it('should read past the first page with one identity', async () => {
			const numbered = (n: number) => ({
				...arbitrator,
				principal: Principal.fromUint8Array(Uint8Array.of(n))
			});
			const fullPage = Array.from({ length: Number(ESCROW_LIST_PAGE_SIZE) }, (_, i) => numbered(i));
			vi.mocked(escrowApi.listArbitrators)
				.mockResolvedValueOnce(fullPage)
				.mockResolvedValueOnce([numbered(200)]);

			expect(await listAllArbitrators()).toHaveLength(fullPage.length + 1);

			const [[first], [second]] = vi.mocked(escrowApi.listArbitrators).mock.calls;
			expect(second.offset).toBe(ESCROW_LIST_PAGE_SIZE);
			expect(second.identity).toBe(first.identity);
		});
	});

	describe('ensureArbitrator', () => {
		const principal = Ed25519KeyIdentity.generate().getPrincipal();

		it('should store the profile', async () => {
			vi.mocked(escrowApi.getArbitrator).mockResolvedValue(arbitrator);
			await ensureArbitrator({ principal });

			expect(get(arbitratorStore)).toBe(arbitrator);
		});

		it('should store null for someone who is not an arbitrator', async () => {
			vi.mocked(escrowApi.getArbitrator).mockResolvedValue(undefined);
			await ensureArbitrator({ principal });

			expect(get(arbitratorStore)).toBeNull();
		});
	});
});
