import { disputesStore } from '$lib/stores/disputes.store';
import type { Dispute } from '$lib/types/dispute';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';

const item = (id: bigint, amount = 1n): Dispute =>
	({ id, arbitration_fee: amount }) as Partial<Dispute> as Dispute;

describe('disputes.store', () => {
	beforeEach(() => disputesStore.reset());

	it('should stay not loaded when one item arrives before the list', () => {
		disputesStore.upsert(item(1n));

		expect(get(disputesStore)).toBeUndefined();
	});

	it('should replace an item it holds and put a new one first', () => {
		disputesStore.set([item(1n), item(2n)]);

		disputesStore.upsert(item(2n, 5n));
		disputesStore.upsert(item(3n));

		expect(get(disputesStore)).toEqual([item(3n), item(1n), item(2n, 5n)]);
	});
});
