import { ESCROW_LIST_PAGE_SIZE, readAllPages } from '$lib/utils/pagination.utils';
import { describe, expect, it, vi } from 'vitest';

const fullPage = Number(ESCROW_LIST_PAGE_SIZE);

const items = (from: number, count: number): number[] =>
	Array.from({ length: count }, (_, i) => from + i);

describe('pagination.utils', () => {
	describe('readAllPages', () => {
		it('should stop after one call when the first page is short', async () => {
			const readPage = vi.fn().mockResolvedValueOnce(items(0, 3));

			expect(await readAllPages({ readPage, idOf: String })).toEqual(items(0, 3));
			expect(readPage).toHaveBeenCalledOnce();
		});

		it('should read the next page while pages come back full', async () => {
			const readPage = vi
				.fn()
				.mockResolvedValueOnce(items(0, fullPage))
				.mockResolvedValueOnce(items(fullPage, 1));

			expect(await readAllPages({ readPage, idOf: String })).toEqual(items(0, fullPage + 1));
			expect(readPage.mock.calls).toEqual([
				[{ offset: 0n, limit: ESCROW_LIST_PAGE_SIZE }],
				[{ offset: ESCROW_LIST_PAGE_SIZE, limit: ESCROW_LIST_PAGE_SIZE }]
			]);
		});

		it('should keep once an item that moved to the next page between two reads', async () => {
			const readPage = vi
				.fn()
				.mockResolvedValueOnce(items(0, fullPage))
				.mockResolvedValueOnce(items(fullPage - 1, 2));

			expect(await readAllPages({ readPage, idOf: String })).toEqual(items(0, fullPage + 1));
		});

		it('should stop on an empty page after an exactly full one', async () => {
			const readPage = vi.fn().mockResolvedValueOnce(items(0, fullPage)).mockResolvedValueOnce([]);

			expect(await readAllPages({ readPage, idOf: String })).toHaveLength(fullPage);
			expect(readPage).toHaveBeenCalledTimes(2);
		});
	});
});
