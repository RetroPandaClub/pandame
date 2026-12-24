import { isNullish, nonNullish } from '@dfinity/utils';
import {
	AuthClient,
	type AuthClientCreateOptions,
	IdbStorage,
	KEY_STORAGE_DELEGATION
} from '@icp-sdk/auth/client';
import type { Identity } from '@icp-sdk/core/agent';
import { DelegationChain, isDelegationValid } from '@icp-sdk/core/identity';

type SignInAuthClientOptions = Pick<
	AuthClientCreateOptions,
	'identityProvider' | 'windowOpenerFeatures' | 'derivationOrigin' | 'openIdProvider'
>;

/**
 * Owns the Internet Identity `AuthClient` and the delegation it stores.
 *
 * This replaces the session handling that `@junobuild/core` used to do behind
 * `signIn` / `signOut` / `onAuthStateChange`. The resulting delegation is an
 * ordinary II delegation, so the principal the satellite sees is unchanged:
 * existing users keep their documents.
 *
 * Modelled on the equivalent provider in `oisy-wallet`.
 */
export class AuthClientProvider {
	static #instance: AuthClientProvider;

	// Dedicated storage so a new sign-in can clear it without touching
	// anything else the app keeps in IndexedDB.
	readonly #storage: IdbStorage;

	private constructor() {
		this.#storage = new IdbStorage();
	}

	static getInstance(): AuthClientProvider {
		if (isNullish(this.#instance)) {
			this.#instance = new AuthClientProvider();
		}

		return this.#instance;
	}

	/**
	 * Never cached: a client reads the stored session once and keeps it, so a
	 * reused one would miss a sign-in made in another tab. It is synchronous so a
	 * sign-in can call it straight from a user-gesture handler without tripping
	 * popup blockers.
	 */
	createAuthClient = (signInOptions?: SignInAuthClientOptions): AuthClient =>
		new AuthClient({
			storage: this.#storage,
			idleOptions: {
				disableIdle: true,
				disableDefaultIdleCallback: true
			},
			...signInOptions
		});

	/**
	 * Resolves the current identity, or `undefined` when signed out.
	 *
	 * We read and validate the delegation straight from IndexedDB rather than
	 * calling `AuthClient.isAuthenticated()`, which is synchronous and reads
	 * `localStorage`, unavailable in a worker context.
	 */
	loadIdentity = async (): Promise<Identity | undefined> => {
		if (!(await this.#hasValidDelegation())) {
			return undefined;
		}

		const identity = await this.createAuthClient().getIdentity();

		// A sign-in stores its delegation before its key. A read in between, such as
		// the one on focus when the popup closes, finds no key: not a session yet.
		return identity.getPrincipal().isAnonymous() ? undefined : identity;
	};

	#hasValidDelegation = async (): Promise<boolean> => {
		const chain = await this.#delegationChain();

		return nonNullish(chain) && isDelegationValid(chain);
	};

	#delegationChain = async (): Promise<DelegationChain | undefined> => {
		const raw = await this.#storage.get(KEY_STORAGE_DELEGATION);

		if (typeof raw !== 'string') {
			return undefined;
		}

		try {
			return DelegationChain.fromJSON(raw);
		} catch {
			return undefined;
		}
	};

	/**
	 * When the current delegation stops being valid, in milliseconds since the
	 * epoch, or `undefined` when there is no delegation to expire.
	 *
	 * The chain is only as good as its earliest-expiring link, so this is the
	 * minimum across the chain rather than the last entry's expiry.
	 */
	delegationExpirationMs = async (): Promise<number | undefined> => {
		const chain = await this.#delegationChain();

		if (isNullish(chain)) {
			return undefined;
		}

		const expirationsNs = chain.delegations.map(({ delegation: { expiration } }) => expiration);

		if (expirationsNs.length === 0) {
			return undefined;
		}

		const earliestNs = expirationsNs.reduce((min, value) => (value < min ? value : min));

		// Delegation expiries are nanoseconds; `Date.now()` is milliseconds.
		return Number(earliestNs / 1_000_000n);
	};
}
