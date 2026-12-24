// The events of the app. `custom-events.d.ts` types their listeners.
type AppEvent = 'pandameReloadDeals';

// `bubbles: true` so `<svelte:window on{Message}>` listeners catch
// events dispatched on `document`.
export const emit = ({ message }: { message: AppEvent }): void => {
	if (typeof document === 'undefined') {
		return;
	}

	document.dispatchEvent(new CustomEvent(message, { bubbles: true }));
};
