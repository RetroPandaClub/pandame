import { emit } from '$lib/utils/events.utils';
import { describe, expect, it, vi } from 'vitest';

describe('events.utils', () => {
	it('should reach a listener on the window', () => {
		const onReload = vi.fn();
		window.addEventListener('pandameReloadDeals', onReload, { once: true });

		emit({ message: 'pandameReloadDeals' });

		expect(onReload).toHaveBeenCalledOnce();
	});
});
