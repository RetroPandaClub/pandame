// Selects the text in an off-screen textarea and runs the legacy copy command,
// which a `clipboard-write=()` Permissions-Policy does not block.
const copyWithExecCommand = (text: string): boolean => {
	if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
		return false;
	}

	const previousFocus = document.activeElement;
	const textarea = document.createElement('textarea');
	textarea.value = text;
	textarea.setAttribute('readonly', '');
	textarea.setAttribute('aria-hidden', 'true');
	textarea.style.position = 'fixed';
	textarea.style.top = '0';
	textarea.style.left = '0';
	textarea.style.opacity = '0';
	textarea.style.pointerEvents = 'none';
	document.body.appendChild(textarea);

	try {
		textarea.focus();
		textarea.select();
		textarea.setSelectionRange(0, text.length);
		return document.execCommand('copy');
	} catch {
		return false;
	} finally {
		textarea.remove();
		if (previousFocus instanceof HTMLElement) {
			previousFocus.focus();
		}
	}
};

/**
 * Browser-only, call it from the click handler. The asset canister's standard
 * security policy sends `Permissions-Policy: clipboard-write=()`, so
 * `navigator.clipboard.writeText` rejects in production and the textarea
 * fallback is what actually copies there. The caller owns the "Copied!" timing.
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
	if (typeof navigator !== 'undefined' && navigator.clipboard !== undefined) {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			// Fall through to the textarea fallback.
		}
	}

	if (copyWithExecCommand(text)) {
		return true;
	}

	console.error('Failed to copy to clipboard.');
	return false;
};

const COPY_FEEDBACK_MS = 1500;

export type CopyOutcome = 'copied' | 'failed';

export interface CopyFeedback {
	copy: (text: string) => Promise<void>;
	destroy: () => void;
}

// Tells how the copy went, then `undefined` when the feedback is over. A second
// copy restarts the timer.
export const createCopyFeedback = (
	onOutcomeChange: (outcome: CopyOutcome | undefined) => void
): CopyFeedback => {
	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	const destroy = () => {
		clearTimeout(resetTimer);
		resetTimer = undefined;
	};

	const copy = async (text: string) => {
		const outcome = (await copyToClipboard(text)) ? 'copied' : 'failed';

		destroy();
		onOutcomeChange(outcome);
		resetTimer = setTimeout(() => {
			resetTimer = undefined;
			onOutcomeChange(undefined);
		}, COPY_FEEDBACK_MS);
	};

	return { copy, destroy };
};
