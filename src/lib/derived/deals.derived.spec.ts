import { dealsAttentionCount } from '$lib/derived/deals.derived';
import { dealsStore } from '$lib/stores/deals.store';
import { userStore } from '$lib/stores/user.store';
import type { Deal } from '$lib/types/deal';
import { msToNs } from '$lib/utils/format.utils';
import { Principal } from '@icp-sdk/core/principal';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';

describe('deals.derived', () => {
	describe('dealsAttentionCount', () => {
		const me = Principal.fromText('ryjl3-tyaaa-aaaaa-aaaba-cai');
		const other = Principal.fromText('2vxsx-fae');

		const deal = (id: bigint, overrides: Partial<Deal>) =>
			({
				id,
				payer: [me],
				recipient: [other],
				payer_consent: { Pending: null },
				recipient_consent: { Accepted: null },
				payer_signature: { Empty: null },
				recipient_signature: { Empty: null },
				expires_at_ns: msToNs(Date.now() + 60_000),
				...overrides
			}) as Deal;

		beforeEach(() => {
			userStore.set({ key: me.toText(), owner: me.toText() });
			dealsStore.reset();
		});

		it('should count the consents and the signatures the user still owes', () => {
			dealsStore.set([
				deal(1n, { status: { Created: null } }),
				deal(2n, { status: { Funded: null } }),
				deal(3n, { status: { Created: null }, payer_consent: { Accepted: null } }),
				deal(4n, { status: { Funded: null }, payer_signature: { Yes: null } }),
				deal(5n, { status: { Settled: null } }),
				deal(6n, { status: { Created: null }, payer: [other] })
			]);

			expect(get(dealsAttentionCount)).toBe(2);
		});

		it('should not count an open tip or an expired deal, which nobody can act on', () => {
			dealsStore.set([
				deal(1n, { status: { Funded: null }, recipient: [] }),
				deal(2n, { status: { Funded: null }, expires_at_ns: 1n }),
				deal(3n, { status: { Created: null }, expires_at_ns: 1n })
			]);

			expect(get(dealsAttentionCount)).toBe(0);
		});

		it('should be zero before the deals load and when signed out', () => {
			expect(get(dealsAttentionCount)).toBe(0);

			dealsStore.set([deal(1n, { status: { Created: null } })]);
			userStore.set(null);

			expect(get(dealsAttentionCount)).toBe(0);
		});
	});
});
