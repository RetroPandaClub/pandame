<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { loadProfile } from '$lib/services/profile.services';
	import { i18n } from '$lib/stores/i18n.store';
	import { profileStore } from '$lib/stores/profile.store';

	let failed = $state(false);

	const load = async () => {
		failed = !(await loadProfile($userPrincipalText));
	};

	$effect(() => {
		load();
	});
</script>

{#if failed && $profileStore === undefined}
	<p class="text-body2 text-danger" role="alert">{$i18n.profile.load_error}</p>
	<Button variant="secondary" onclick={load}>{$i18n.core.text.try_again}</Button>
{/if}
