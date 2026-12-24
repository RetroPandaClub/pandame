import type { Attachment } from 'svelte/attachments';

const FOCUSABLE = ['a[href]', 'button', 'input', 'select', 'textarea', '[tabindex]']
	.map((selector) => `${selector}:not([disabled]):not([tabindex="-1"])`)
	.join(', ');

const focusableIn = (dialog: HTMLElement): HTMLElement[] =>
	[...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
		(element) => element.checkVisibility?.() ?? true
	);

/**
 * Keeps the keyboard inside an open dialog, which needs `tabindex="-1"`: takes
 * the focus when it opens, goes round on Tab, and gives the focus back to what
 * had it when it closes.
 */
export const holdFocus: Attachment<HTMLElement> = (dialog) => {
	const previous = document.activeElement;
	dialog.focus();

	// On the document: a button that turns itself off drops the focus outside the dialog.
	const onKeydown = (event: KeyboardEvent) => {
		if (event.key !== 'Tab') {
			return;
		}

		const items = focusableIn(dialog);
		const index = items.findIndex((item) => item === document.activeElement);
		const leaving = event.shiftKey ? index <= 0 : index === -1 || index === items.length - 1;

		if (leaving) {
			event.preventDefault();
			(items.at(event.shiftKey ? -1 : 0) ?? dialog).focus();
		}
	};

	document.addEventListener('keydown', onKeydown);

	return () => {
		document.removeEventListener('keydown', onKeydown);

		if (previous instanceof HTMLElement) {
			previous.focus();
		}
	};
};
