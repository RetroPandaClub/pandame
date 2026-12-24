import { holdFocus } from '$lib/utils/focus.utils';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('focus.utils', () => {
	const byId = (id: string) => document.getElementById(id) as HTMLButtonElement;
	const tab = (shiftKey = false) => {
		const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, cancelable: true });
		document.dispatchEvent(event);

		return event;
	};

	let release: ReturnType<typeof holdFocus>;

	beforeEach(() => {
		document.body.innerHTML = `
			<button id="opener"></button>
			<div id="dialog" tabindex="-1">
				<button id="first"></button><button id="middle"></button>
				<button id="off" disabled></button><button id="last"></button>
			</div>`;
		byId('opener').focus();
		release = holdFocus(byId('dialog'));
	});

	afterEach(() => release?.());

	it('should take the focus and give it back when the dialog closes', () => {
		expect(document.activeElement?.id).toBe('dialog');

		release?.();

		expect(document.activeElement?.id).toBe('opener');
	});

	it('should go round at both ends', () => {
		byId('last').focus();
		tab();
		expect(document.activeElement?.id).toBe('first');

		tab(true);
		expect(document.activeElement?.id).toBe('last');
	});

	it('should leave the steps in between to the browser', () => {
		byId('first').focus();

		expect(tab().defaultPrevented).toBe(false);
	});

	it('should bring back the focus that a button lost by turning itself off', () => {
		byId('middle').focus();
		byId('middle').blur();

		tab();

		expect(document.activeElement?.id).toBe('first');
	});

	it('should stop listening once closed', () => {
		release?.();

		expect(tab().defaultPrevented).toBe(false);
	});
});
