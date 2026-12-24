<script lang="ts">
	import { onMount } from 'svelte';
	import { browser, dev } from '$app/env';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { resetArbitrator } from '$lib/services/arbitrator.services';
	import { initAuth, watchAuth } from '$lib/services/auth.services';
	import { loadProfile } from '$lib/services/profile.services';

	// Skip the session restore under `?dev=1`: it would resolve to "signed
	// out" and clobber the mock user `DevAuth` injected.
	const isDevBypass = (): boolean => {
		if (!dev || !browser) {
			return false;
		}

		return new URLSearchParams(window.location.search).has('dev');
	};

	onMount(() => {
		if (isDevBypass()) {
			return;
		}

		initAuth();

		return watchAuth();
	});

	$effect(() => {
		if ($userPrincipalText === undefined) {
			resetArbitrator();
		}
	});

	// One central `loadProfile` so badges in shared chrome can render
	// the avatar without every page re-issuing the call.
	$effect(() => {
		loadProfile($userPrincipalText);
	});
</script>
