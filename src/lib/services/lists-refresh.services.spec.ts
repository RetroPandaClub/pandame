import { listAllMyDeals } from '$lib/services/deal.services';
import { listAllMyDisputes } from '$lib/services/dispute.services';
import { reloadLists, resetLists } from '$lib/services/lists-refresh.services';
import { dealsStore } from '$lib/stores/deals.store';
import { disputesStore } from '$lib/stores/disputes.store';
import { listsFailedStore } from '$lib/stores/lists-failed.store';
import type { Deal } from '$lib/types/deal';
import type { Dispute } from '$lib/types/dispute';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/services/deal.services');
vi.mock('$lib/services/dispute.services');

describe('lists-refresh.services', () => {
	const older = [{ id: 1n }] as Deal[];
	const newer = [{ id: 2n }, { id: 1n }] as Deal[];
	const disputes = [{ id: 9n }] as Dispute[];

	beforeEach(() => {
		vi.clearAllMocks();
		resetLists();
		vi.mocked(listAllMyDeals).mockResolvedValue(newer);
		vi.mocked(listAllMyDisputes).mockResolvedValue(disputes);
	});

	describe('reloadLists', () => {
		it('should put both lists in their stores', async () => {
			await reloadLists();

			expect(get(dealsStore)).toBe(newer);
			expect(get(disputesStore)).toBe(disputes);
		});

		it('should keep the other list when one fails', async () => {
			vi.spyOn(console, 'error').mockImplementationOnce(() => {});
			vi.mocked(listAllMyDeals).mockRejectedValueOnce(new Error('offline'));

			await reloadLists();

			expect(get(dealsStore)).toBeUndefined();
			expect(get(disputesStore)).toBe(disputes);
			expect(get(listsFailedStore)).toBe(true);
		});

		it('should forget a failure once the lists are read, or the user changes', async () => {
			listsFailedStore.set(true);
			await reloadLists();
			expect(get(listsFailedStore)).toBe(false);

			listsFailedStore.set(true);
			resetLists();
			expect(get(listsFailedStore)).toBe(false);
		});

		it('should drop an answer that a later read overtook', async () => {
			let answerOlder = (_: Deal[]) => {};
			vi.mocked(listAllMyDeals).mockReturnValueOnce(
				new Promise((resolve) => (answerOlder = resolve))
			);

			const first = reloadLists();
			await reloadLists();
			answerOlder(older);
			await first;

			expect(get(dealsStore)).toBe(newer);
		});

		it('should drop an answer that arrives after the user changed', async () => {
			const pending = reloadLists();
			resetLists();
			await pending;

			expect(get(dealsStore)).toBeUndefined();
			expect(get(disputesStore)).toBeUndefined();
		});
	});
});
