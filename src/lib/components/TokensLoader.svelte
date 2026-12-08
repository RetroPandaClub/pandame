<script lang="ts">
	import { SUPPORTED_LEDGERS } from '$lib/constants/tokens.constants';
	import { loadToken } from '$lib/services/balance.services';

	// Public reads: loaded once at start, signed in or not.
	$effect(() => {
		for (const token of SUPPORTED_LEDGERS) {
			loadToken({ token }).catch((err: unknown) =>
				console.error(`Failed to load the token of ${token.ledgerCanisterId}:`, err)
			);
		}
	});
</script>
