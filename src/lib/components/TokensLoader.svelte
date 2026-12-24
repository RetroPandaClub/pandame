<script lang="ts">
	import { SUPPORTED_LEDGERS } from '$lib/constants/tokens.constants';
	import { loadToken } from '$lib/services/balance.services';
	import { tokenFailedStore } from '$lib/stores/token-failed.store';
	import { retryUntilLoaded } from '$lib/utils/retry.utils';

	// Public reads, signed in or not. No amount can be typed or shown without them.
	$effect(() => {
		const stops = SUPPORTED_LEDGERS.map((token) =>
			retryUntilLoaded({
				name: `the token of ${token.ledgerCanisterId}`,
				load: () => loadToken({ token }),
				onload: () => tokenFailedStore.set(false),
				onfail: () => tokenFailedStore.set(true)
			})
		);

		return () => stops.forEach((stop) => stop());
	});
</script>
