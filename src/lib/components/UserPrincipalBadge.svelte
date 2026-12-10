<script lang="ts">
	import Avatar from '$lib/components/Avatar.svelte';
	import CopyablePrincipal from '$lib/components/CopyablePrincipal.svelte';
	import { profileDisplayName } from '$lib/derived/profile.derived';
	import { userPrincipalShort, userPrincipalText } from '$lib/derived/user.derived';
	import { i18n } from '$lib/stores/i18n.store';
	import { profileStore } from '$lib/stores/profile.store';

	interface Props {
		/** Avatar size (mirrors the underlying Avatar component). */
		size?: 'sm' | 'md' | 'lg' | 'xl';
	}

	let { size = 'md' }: Props = $props();

	// Mirror the Profile page's avatar source so the header trailing
	// avatar and the big body avatar always agree (Auth.svelte
	// bootstraps `profileStore` after sign-in; `ensureProfile` seeds
	// `avatar_url` with a deterministic DiceBear default, so this is
	// defined for every signed-in user).
	let avatarSrc = $derived($profileStore?.avatar_url);
	let avatarLabel = $derived($profileDisplayName || $userPrincipalShort);
</script>

<!-- Avatar falls back to caller-principal initials when no image is set. -->
<CopyablePrincipal
	principal={$userPrincipalText ?? ''}
	ariaLabel={$i18n.core.text.copy_principal_aria}
	class="text-default-inverse gap-[12px] font-sans text-[15px] font-normal"
>
	{#snippet trailing()}
		<Avatar src={avatarSrc} fallback={avatarLabel} {size} alt={avatarLabel} />
	{/snippet}
</CopyablePrincipal>
