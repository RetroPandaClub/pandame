declare module 'svelte/elements' {
	// The parameter only matches the interface it extends.
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	export interface HTMLAttributes<T> {
		onpandameReloadDeals?: (event: CustomEvent<undefined>) => void;
	}
}

export {};
