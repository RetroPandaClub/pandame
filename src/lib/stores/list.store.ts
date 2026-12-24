import { writable, type Readable } from 'svelte/store';

/** A list read from the canister; `undefined` until it is loaded. */
export interface ListStore<T extends { id: bigint }> extends Readable<T[] | undefined> {
	set: (items: T[]) => void;
	/** Replaces the item with the same id, or puts a new one first. */
	upsert: (item: T) => void;
	reset: () => void;
}

export const initListStore = <T extends { id: bigint }>(): ListStore<T> => {
	const { subscribe, set, update } = writable<T[] | undefined>(undefined);

	return {
		subscribe,
		set,
		upsert: (item) =>
			update((current) => {
				// Not loaded yet: one item would pass for the whole list.
				if (current === undefined) {
					return undefined;
				}

				return current.some(({ id }) => id === item.id)
					? current.map((other) => (other.id === item.id ? item : other))
					: [item, ...current];
			}),
		reset: () => set(undefined)
	};
};
