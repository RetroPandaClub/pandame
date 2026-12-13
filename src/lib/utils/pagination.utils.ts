// The most `list_my_deals` and `list_my_disputes` return in one call.
export const ESCROW_LIST_PAGE_SIZE = 100n;

// The escrow answers a list one page at a time; read pages until one comes
// back short, so the caller gets every item and not only the first page.
export const readAllPages = async <T>(
	readPage: (args: { offset: bigint; limit: bigint }) => Promise<T[]>
): Promise<T[]> => {
	const items: T[] = [];

	for (let offset = 0n; ; offset += ESCROW_LIST_PAGE_SIZE) {
		const page = await readPage({ offset, limit: ESCROW_LIST_PAGE_SIZE });
		items.push(...page);

		if (BigInt(page.length) < ESCROW_LIST_PAGE_SIZE) {
			return items;
		}
	}
};
