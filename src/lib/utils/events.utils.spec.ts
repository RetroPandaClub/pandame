import { emit } from '$lib/utils/events.utils';
import { describe, expect, it, vi } from 'vitest';

describe('events.utils', () => {
	it('should reach a listener on the window with the detail it carries', () => {
		const onEvent = vi.fn();
		window.addEventListener('pandameTest', onEvent, { once: true });

		emit({ message: 'pandameTest', detail: 7 });

		expect(onEvent).toHaveBeenCalledOnce();
		expect(onEvent.mock.calls[0][0].detail).toBe(7);
	});
});
