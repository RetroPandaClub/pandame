// The most items a single call to an escrow list endpoint can return.
export const ESCROW_LIST_PAGE_SIZE = 100n;

/**
 * Reads every page of an escrow list, one after the other, until one comes
 * back short. A new item pushes the others along between two pages, so the
 * last of one can come again as the first of the next: `idOf` tells them apart.
 */
export const readAllPages = async <T>({
	readPage,
	idOf
}: {
	readPage: (args: { offset: bigint; limit: bigint }) => Promise<T[]>;
	idOf: (item: T) => bigint | string;
}): Promise<T[]> => {
	const items = new Map<bigint | string, T>();

	for (let offset = 0n; ; offset += ESCROW_LIST_PAGE_SIZE) {
		const page = await readPage({ offset, limit: ESCROW_LIST_PAGE_SIZE });
		page.forEach((item) => items.set(idOf(item), item));

		if (BigInt(page.length) < ESCROW_LIST_PAGE_SIZE) {
			return [...items.values()];
		}
	}
};
