import { getAgent } from '$lib/actors/agents.ic';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { describe, expect, it, vi } from 'vitest';

// A dev build fetches the root key over the network.
vi.mock('$lib/env/app.env', () => ({ isDev: () => false }));

describe('agents.ic', () => {
	describe('getAgent', () => {
		it('should sign with the latest identity of a principal that signed in again', async () => {
			const expired = Ed25519KeyIdentity.generate(new Uint8Array(32).fill(1));
			const renewed = Ed25519KeyIdentity.generate(new Uint8Array(32).fill(1));
			const signExpired = vi.spyOn(expired, 'transformRequest');
			const signRenewed = vi.spyOn(renewed, 'transformRequest');

			await getAgent({ identity: expired });
			const agent = await getAgent({ identity: renewed });
			await agent.createReadStateRequest({ paths: [] });

			expect(signRenewed).toHaveBeenCalledOnce();
			expect(signExpired).not.toHaveBeenCalled();
		});
	});
});
