import * as escrowApi from '$lib/api/escrow.api';
import {
	acceptDeal,
	cancelDeal,
	reclaimDeal,
	rejectDeal,
	signNo,
	signYes
} from '$lib/services/deal.services';
import { dealsStore } from '$lib/stores/deals.store';
import type { Deal } from '$lib/types/deal';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { identity } = await vi.hoisted(async () => {
	const { Ed25519KeyIdentity } = await import('@icp-sdk/core/identity');
	return { identity: Ed25519KeyIdentity.generate() };
});

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: () => Promise.resolve(identity)
}));

// Every action on a deal ends the same way: the new deal in the store, then a reload for the rest.
describe('deal.services actions', () => {
	const deal = (amount: bigint) =>
		({ id: 7n, amount, recipient: [identity.getPrincipal()] }) as Partial<Deal> as Deal;
	const onReload = vi.fn();

	const actions = [
		{ name: 'acceptDeal', act: acceptDeal, call: escrowApi.acceptDeal },
		{ name: 'signYes', act: signYes, call: escrowApi.signYes },
		{ name: 'signNo', act: signNo, call: escrowApi.signNo },
		{ name: 'rejectDeal', act: rejectDeal, call: escrowApi.rejectDeal },
		{ name: 'cancelDeal', act: cancelDeal, call: escrowApi.cancelDeal },
		{ name: 'reclaimDeal', act: reclaimDeal, call: escrowApi.reclaimDeal }
	];

	beforeEach(() => {
		vi.clearAllMocks();
		dealsStore.set([deal(1n)]);
		window.addEventListener('pandameReloadDeals', onReload);
	});

	afterEach(() => window.removeEventListener('pandameReloadDeals', onReload));

	it.each(actions)('$name should store what the canister answers', async ({ act, call }) => {
		vi.mocked(call).mockResolvedValueOnce(deal(2n));

		await expect(act({ dealId: 7n })).resolves.toEqual(deal(2n));

		expect(call).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ identity, dealId: 7n }));
		expect(get(dealsStore)).toEqual([deal(2n)]);
		expect(onReload).toHaveBeenCalledOnce();
	});

	it.each(actions)('$name should change nothing when it is refused', async ({ act, call }) => {
		vi.mocked(call).mockRejectedValueOnce(new Error('refused'));

		await expect(act({ dealId: 7n })).rejects.toThrow('refused');

		expect(get(dealsStore)).toEqual([deal(1n)]);
		expect(onReload).not.toHaveBeenCalled();
	});
});
