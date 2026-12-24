<script lang="ts">
	import { onMount } from 'svelte';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { isDevBypass } from '$lib/env/app.env';
	import { initAuth, watchAuth } from '$lib/services/auth.services';
	import { ensureProfile } from '$lib/services/profile.services';
	import { profileStore } from '$lib/stores/profile.store';

	onMount(() => {
		// The restore would answer "signed out" and drop the user `DevAuth` put in.
		if (isDevBypass()) {
			return;
		}

		initAuth();

		return watchAuth();
	});

	// One central `ensureProfile` so badges in shared chrome can render
	// the avatar without every page re-issuing the call.
	$effect(() => {
		const text = $userPrincipalText;
		if (text === undefined || text.length === 0) {
			profileStore.reset();
			return;
		}
		(async () => {
			try {
				const profile = await ensureProfile(text);
				profileStore.set(profile);
			} catch (err) {
				console.error('Failed to bootstrap profile after sign-in:', err);
			}
		})();
	});
</script>
