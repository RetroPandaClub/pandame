<script lang="ts">
	import { userSignedIn } from '$lib/derived/user.derived';
	import { reloadLists, resetLists } from '$lib/services/lists-refresh.services';
	import { emit } from '$lib/utils/events.utils';

	const POLL_INTERVAL_MS = 30_000;

	$effect(() => {
		if (!$userSignedIn) {
			resetLists();
			return;
		}

		emit({ message: 'pandameReloadDeals' });
		const id = setInterval(() => emit({ message: 'pandameReloadDeals' }), POLL_INTERVAL_MS);
		return () => clearInterval(id);
	});
</script>

<svelte:window onpandameReloadDeals={reloadLists} />
