import { dealsStore } from '$lib/stores/deals.store';
import type { Deal } from '$lib/types/deal';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';

const item = (id: bigint, amount = 1n): Deal => ({ id, amount: amount }) as Partial<Deal> as Deal;

describe('deals.store', () => {
	beforeEach(() => dealsStore.reset());

	it('should stay not loaded when one item arrives before the list', () => {
		dealsStore.upsert(item(1n));

		expect(get(dealsStore)).toBeUndefined();
	});

	it('should replace an item it holds and put a new one first', () => {
		dealsStore.set([item(1n), item(2n)]);

		dealsStore.upsert(item(2n, 5n));
		dealsStore.upsert(item(3n));

		expect(get(dealsStore)).toEqual([item(3n), item(1n), item(2n, 5n)]);
	});
});
