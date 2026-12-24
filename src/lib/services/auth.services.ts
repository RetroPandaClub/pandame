import { II_MAX_TIME_TO_LIVE_NS, II_WINDOW_FEATURES } from '$lib/constants/app.constants';
import { AuthClientProvider } from '$lib/providers/auth-client.providers';
import { userStore } from '$lib/stores/user.store';
import type { User } from '$lib/types/user';
import { isNullish, nonNullish } from '@dfinity/utils';
import type { Identity } from '@icp-sdk/core/agent';

// No derivation origin is set, so Internet Identity derives each principal from
// the origin the app is served from. Another origin would give every user a new
// principal, without their deals, funds and profile.

/**
 * One-Click sign-in providers of Internet Identity 2.0. II runs the OIDC flow
 * and returns a delegation like any other, so nothing after the sign-in depends
 * on the provider.
 */
export type OpenIdProvider = 'google' | 'apple' | 'microsoft';

const toUser = (identity: Identity): User => {
	const key = identity.getPrincipal().toText();

	return { key, owner: key };
};

// `initAuth` runs once, so without this timer the UI would keep presenting a
// signed-in user after the delegation expired, while every canister call failed.
let signOutTimer: ReturnType<typeof setTimeout> | undefined;

const clearScheduledSignOut = () => {
	if (nonNullish(signOutTimer)) {
		clearTimeout(signOutTimer);
		signOutTimer = undefined;
	}
};

const scheduleSignOut = async () => {
	clearScheduledSignOut();

	const expiration = await AuthClientProvider.getInstance().delegationExpiration();

	if (isNullish(expiration)) {
		return;
	}

	// Reads the session again rather than signing out: another tab may have renewed it.
	signOutTimer = setTimeout(syncAuth, expiration - Date.now());
};

export const signIn = async ({
	openIdProvider
}: { openIdProvider?: OpenIdProvider } = {}): Promise<void> => {
	// Built synchronously, inside the user-gesture call stack, so the popup is
	// not blocked (Safari in particular).
	const authClient = AuthClientProvider.getInstance().createAuthClient({
		windowOpenerFeatures: II_WINDOW_FEATURES,
		...(nonNullish(openIdProvider) && { openIdProvider })
	});

	const identity = await authClient.signIn({ maxTimeToLive: II_MAX_TIME_TO_LIVE_NS });

	userStore.set(toUser(identity));

	await scheduleSignOut();
};

export const signOut = async (): Promise<void> => {
	clearScheduledSignOut();

	await AuthClientProvider.getInstance().createAuthClient().logout();

	userStore.set(null);
};

/**
 * Reconciles the store with whatever delegation is actually in storage.
 *
 * Used both to restore the session on load and to re-check it later. The
 * delegation lives in IndexedDB, which is shared across tabs: signing out in
 * one tab removes it, and without a re-check this tab would keep showing a
 * signed-in user until its own expiry timer fired, while every authenticated
 * call silently got no identity.
 *
 * Never rejects. Callers invoke this from `onMount` and from event handlers,
 * where a rejection would surface as an unhandled promise rejection and,
 * worse, leave the store in its initial `undefined` ("not known yet") state,
 * which guards wait on forever. Anything that goes wrong reading the
 * delegation (blocked or unavailable IndexedDB, a corrupt entry) means we
 * cannot prove the user is signed in, so the safe answer is `null`.
 */
export const syncAuth = async (): Promise<void> => {
	try {
		const identity = await AuthClientProvider.getInstance().loadIdentity();

		userStore.set(isNullish(identity) ? null : toUser(identity));

		if (nonNullish(identity)) {
			await scheduleSignOut();
		}
	} catch (err) {
		console.error('Failed to restore the session:', err);

		userStore.set(null);
	}
};

/** Restores the session on load. */
export const initAuth = syncAuth;

/**
 * Re-checks the delegation whenever this tab becomes visible or focused.
 *
 * A sign-out in another tab empties the shared storage, and without this the UI
 * of this one would disagree with it. Returns a teardown function for `onMount`.
 */
export const watchAuth = (): (() => void) => {
	const reconcile = () => {
		// Only worth re-reading when this tab is actually being looked at.
		if (document.visibilityState === 'visible') {
			syncAuth();
		}
	};

	document.addEventListener('visibilitychange', reconcile);
	window.addEventListener('focus', reconcile);

	return () => {
		document.removeEventListener('visibilitychange', reconcile);
		window.removeEventListener('focus', reconcile);
	};
};
