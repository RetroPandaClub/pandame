<script lang="ts">
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { reloadLists, resetLists } from '$lib/services/lists-refresh.services';
	import { emit } from '$lib/utils/events.utils';

	const POLL_INTERVAL_MS = 30_000;

	// Keyed by the principal, not by "signed in": a sign-in made in another tab
	// can replace the user of this one without a sign-out in between.
	$effect(() => {
		const principal = $userPrincipalText;
		resetLists();

		if (principal === undefined) {
			return;
		}

		emit({ message: 'pandameReloadDeals' });
		const id = setInterval(() => emit({ message: 'pandameReloadDeals' }), POLL_INTERVAL_MS);
		return () => clearInterval(id);
	});
</script>

<svelte:window onpandameReloadDeals={reloadLists} />
