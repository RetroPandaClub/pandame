import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import {
	deregisterArbitrator,
	ensureArbitrator,
	resetArbitrator
} from '$lib/services/arbitrator.services';
import { arbitratorStore } from '$lib/stores/arbitrator.store';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/services/identity.services', () => ({ safeGetIdentityOnce: vi.fn() }));

describe('arbitrator.services', () => {
	const ada = Ed25519KeyIdentity.generate().getPrincipal();
	const grace = Ed25519KeyIdentity.generate().getPrincipal();
	const profile = (principal: typeof ada) =>
		({ principal }) as Partial<EscrowDid.ArbitratorProfile> as EscrowDid.ArbitratorProfile;

	beforeEach(() => {
		vi.clearAllMocks();
		arbitratorStore.reset();
	});

	it('should tell a user who is not an arbitrator from one not read yet', async () => {
		vi.mocked(escrowApi.getArbitrator).mockResolvedValue(undefined);

		const read = ensureArbitrator({ principal: ada });

		expect(get(arbitratorStore)).toBeUndefined();
		await read;
		expect(get(arbitratorStore)).toBeNull();
	});

	it('should not show the record of the last user to the next one', async () => {
		vi.mocked(escrowApi.getArbitrator).mockResolvedValueOnce(profile(ada));
		await ensureArbitrator({ principal: ada });
		vi.mocked(escrowApi.getArbitrator).mockRejectedValueOnce(new Error('offline'));

		await expect(ensureArbitrator({ principal: grace })).rejects.toThrow('offline');

		expect(get(arbitratorStore)).toBeUndefined();
	});

	it('should drop an answer that arrives after the user changed', async () => {
		let answerAda: (value: EscrowDid.ArbitratorProfile) => void = () => {};
		vi.mocked(escrowApi.getArbitrator)
			.mockImplementationOnce(() => new Promise((resolve) => (answerAda = resolve)))
			.mockResolvedValueOnce(profile(grace));

		const late = ensureArbitrator({ principal: ada });
		await ensureArbitrator({ principal: grace });
		answerAda(profile(ada));
		await late;

		expect(get(arbitratorStore)?.principal).toBe(grace);
	});

	it('should keep the new status when an older read arrives after the change', async () => {
		let answer: (value: EscrowDid.ArbitratorProfile) => void = () => {};
		const updated = profile(ada);
		vi.mocked(escrowApi.getArbitrator).mockImplementationOnce(
			() => new Promise((resolve) => (answer = resolve))
		);
		vi.mocked(escrowApi.deregisterArbitrator).mockResolvedValueOnce(updated);

		const late = ensureArbitrator({ principal: ada });
		await deregisterArbitrator();
		answer(profile(ada));
		await late;

		expect(get(arbitratorStore)).toBe(updated);
	});

	it('should stay empty when a read arrives after the sign-out', async () => {
		let answer: (value: EscrowDid.ArbitratorProfile) => void = () => {};
		vi.mocked(escrowApi.getArbitrator).mockImplementationOnce(
			() => new Promise((resolve) => (answer = resolve))
		);

		const late = ensureArbitrator({ principal: ada });
		await vi.waitFor(() => expect(escrowApi.getArbitrator).toHaveBeenCalled());
		resetArbitrator();
		answer(profile(ada));
		await late;

		expect(get(arbitratorStore)).toBeUndefined();
	});
});
