import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copyToClipboard, createCopyFeedback } from './clipboard.utils';

const consoleErrorSpy = vi.spyOn(console, 'error');

// jsdom does not implement execCommand, so each test installs its own.
const stubExecCommand = (impl: (commandId: string) => boolean) => {
	const execCommand = vi.fn(impl);
	Object.defineProperty(document, 'execCommand', {
		value: execCommand,
		configurable: true,
		writable: true
	});
	return execCommand;
};

describe('clipboard.utils', () => {
	describe('copyToClipboard', () => {
		beforeEach(() => {
			consoleErrorSpy.mockClear();
			consoleErrorSpy.mockImplementation(() => {});
			stubExecCommand(() => false);
		});

		afterEach(() => {
			vi.unstubAllGlobals();
			Reflect.deleteProperty(document, 'execCommand');
		});

		it('writes the text with navigator.clipboard.writeText', async () => {
			const writeText = vi.fn().mockResolvedValue(undefined);
			vi.stubGlobal('navigator', { clipboard: { writeText } });
			const execCommand = stubExecCommand(() => true);

			await expect(copyToClipboard('hello')).resolves.toBe(true);

			expect(writeText).toHaveBeenCalledExactlyOnceWith('hello');
			expect(execCommand).not.toHaveBeenCalled();
			expect(consoleErrorSpy).not.toHaveBeenCalled();
		});

		it('falls back to execCommand when writeText rejects', async () => {
			const writeText = vi.fn().mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
			vi.stubGlobal('navigator', { clipboard: { writeText } });
			let selected: string | undefined;
			const execCommand = stubExecCommand(() => {
				const active = document.activeElement;
				selected = active instanceof HTMLTextAreaElement ? active.value : undefined;
				return true;
			});

			await expect(copyToClipboard('hello')).resolves.toBe(true);

			expect(execCommand).toHaveBeenCalledExactlyOnceWith('copy');
			expect(selected).toBe('hello');
			expect(consoleErrorSpy).not.toHaveBeenCalled();
		});

		it('falls back to execCommand when the Clipboard API is missing', async () => {
			vi.stubGlobal('navigator', {});
			const execCommand = stubExecCommand(() => true);

			await expect(copyToClipboard('hello')).resolves.toBe(true);

			expect(execCommand).toHaveBeenCalledExactlyOnceWith('copy');
		});

		it('removes the fallback textarea and restores focus', async () => {
			vi.stubGlobal('navigator', {});
			stubExecCommand(() => true);
			const button = document.createElement('button');
			document.body.appendChild(button);
			button.focus();

			await copyToClipboard('hello');

			expect(document.querySelector('textarea')).toBeNull();
			expect(document.activeElement).toBe(button);
			button.remove();
		});

		it('returns false and never logs the text when every method fails', async () => {
			const writeText = vi.fn().mockRejectedValue(new Error('denied'));
			vi.stubGlobal('navigator', { clipboard: { writeText } });
			stubExecCommand(() => false);

			await expect(copyToClipboard('secret-principal')).resolves.toBe(false);

			expect(consoleErrorSpy).toHaveBeenCalledExactlyOnceWith('Failed to copy to clipboard.');
		});

		it('returns false when execCommand throws', async () => {
			vi.stubGlobal('navigator', {});
			stubExecCommand(() => {
				throw new Error('unsupported');
			});

			await expect(copyToClipboard('hello')).resolves.toBe(false);
			expect(document.querySelector('textarea')).toBeNull();
		});
	});

	describe('createCopyFeedback', () => {
		let writeText: ReturnType<typeof vi.fn>;

		beforeEach(() => {
			vi.useFakeTimers();
			consoleErrorSpy.mockClear();
			consoleErrorSpy.mockImplementation(() => {});
			stubExecCommand(() => false);
			writeText = vi.fn().mockResolvedValue(undefined);
			vi.stubGlobal('navigator', { clipboard: { writeText } });
		});

		afterEach(() => {
			vi.useRealTimers();
			vi.unstubAllGlobals();
			Reflect.deleteProperty(document, 'execCommand');
		});

		it('copies the full text it is given', async () => {
			const { copy } = createCopyFeedback(vi.fn());

			await copy('aaaaa-bbbbb-ccccc-ddddd-cai');

			expect(writeText).toHaveBeenCalledExactlyOnceWith('aaaaa-bbbbb-ccccc-ddddd-cai');
		});

		it('shows the feedback after a successful copy and hides it after 1.5 s', async () => {
			const onOutcomeChange = vi.fn();
			const { copy } = createCopyFeedback(onOutcomeChange);

			await copy('hello');

			expect(onOutcomeChange).toHaveBeenCalledExactlyOnceWith('copied');

			vi.advanceTimersByTime(1499);
			expect(onOutcomeChange).toHaveBeenCalledOnce();

			vi.advanceTimersByTime(1);
			expect(onOutcomeChange.mock.calls).toEqual([['copied'], [undefined]]);
		});

		it('says when the copy fails, for the same 1.5 s', async () => {
			writeText.mockRejectedValue(new Error('denied'));
			const onOutcomeChange = vi.fn();
			const { copy } = createCopyFeedback(onOutcomeChange);

			await copy('hello');
			vi.runAllTimers();

			expect(onOutcomeChange.mock.calls).toEqual([['failed'], [undefined]]);
		});

		it('restarts the timer on a second copy', async () => {
			const onOutcomeChange = vi.fn();
			const { copy } = createCopyFeedback(onOutcomeChange);

			await copy('hello');
			vi.advanceTimersByTime(1000);
			await copy('hello');
			vi.advanceTimersByTime(1000);

			expect(onOutcomeChange).not.toHaveBeenCalledWith(undefined);

			vi.advanceTimersByTime(500);
			expect(onOutcomeChange.mock.calls).toEqual([['copied'], ['copied'], [undefined]]);
		});

		it('drops the pending reset on destroy', async () => {
			const onOutcomeChange = vi.fn();
			const { copy, destroy } = createCopyFeedback(onOutcomeChange);

			await copy('hello');
			destroy();
			vi.runAllTimers();

			expect(onOutcomeChange).toHaveBeenCalledExactlyOnceWith('copied');
		});
	});
});
