import { initListStore } from '$lib/stores/list.store';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';

const item = (id: bigint, amount = 1n) => ({ id, amount });

describe('list.store', () => {
	const store = initListStore<ReturnType<typeof item>>();

	beforeEach(() => store.reset());

	it('should stay not loaded when one item arrives before the list', () => {
		store.upsert(item(1n));

		expect(get(store)).toBeUndefined();
	});

	it('should replace an item it holds and put a new one first', () => {
		store.set([item(1n), item(2n)]);

		store.upsert(item(2n, 5n));
		store.upsert(item(3n));

		expect(get(store)).toEqual([item(3n), item(1n), item(2n, 5n)]);
	});
});
