<script lang="ts">
	import { Principal } from '@icp-sdk/core/principal';
	import { goto } from '$app/navigation';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import LogoutConfirmModal from '$lib/components/LogoutConfirmModal.svelte';
	import ProfilePhoto from '$lib/components/ProfilePhoto.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import UserPrincipalBadge from '$lib/components/UserPrincipalBadge.svelte';
	import PencilIcon from '$lib/components/icons/PencilIcon.svelte';
	import { isArbitrator } from '$lib/derived/arbitrator.derived';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { ensureArbitrator } from '$lib/services/arbitrator.services';
	import { ensureProfile } from '$lib/services/profile.services';
	import { arbitratorStore } from '$lib/stores/arbitrator.store';
	import { i18n } from '$lib/stores/i18n.store';
	import { profileStore } from '$lib/stores/profile.store';

	let principalText = $derived($userPrincipalText);
	let logoutOpen = $state(false);

	$effect(() => {
		const text = principalText;
		if (text === undefined || text.length === 0) {
			profileStore.reset();
			arbitratorStore.reset();
			return;
		}
		(async () => {
			try {
				const loaded = await ensureProfile(text);
				profileStore.set(loaded);
			} catch (err) {
				console.error('Failed to ensure profile:', err);
			}
		})();
		(async () => {
			try {
				const principal = Principal.fromText(text);
				await ensureArbitrator({ principal });
			} catch (err) {
				// Non-fatal: the user simply isn't surfaced as an arbitrator.
				console.error('Failed to load arbitrator profile:', err);
			}
		})();
	});
</script>

<svelte:head>
	<title>{$i18n.profile.title} · {$i18n.layout.title}</title>
</svelte:head>

<AuthGuard />

<BrandHeader title={$i18n.profile.title} tone="success">
	{#snippet trailing()}
		<UserPrincipalBadge />
	{/snippet}
</BrandHeader>

<Sheet paddingClass="px-[34px] pt-[80px] pb-[120px]" class="gap-[28px]">
	<ProfilePhoto />

	<nav class="flex flex-col gap-[18px]" aria-label={$i18n.profile.title}>
		<button
			type="button"
			onclick={async () => {
				await goto('/profile/edit');
			}}
			class="text-default flex items-center justify-between border-b border-[var(--color-border-soft)] py-[14px] font-sans text-[18px] font-normal transition-opacity hover:opacity-70"
		>
			<span class="flex items-center gap-[14px]">
				<span class="text-primary-stroke flex h-[20px] w-[20px] items-center"><PencilIcon /></span>
				{$i18n.profile.section_edit}
			</span>
			<span class="text-subtle font-sans text-[20px]" aria-hidden="true">›</span>
		</button>

		<button
			type="button"
			onclick={async () => {
				await goto('/profile/wallet');
			}}
			class="text-default flex items-center justify-between border-b border-[var(--color-border-soft)] py-[14px] font-sans text-[18px] font-normal transition-opacity hover:opacity-70"
		>
			<span>{$i18n.profile.wallet_action}</span>
			<span class="text-subtle font-sans text-[20px]" aria-hidden="true">›</span>
		</button>

		<button
			type="button"
			onclick={async () => {
				await goto('/history');
			}}
			class="text-default flex items-center justify-between border-b border-[var(--color-border-soft)] py-[14px] font-sans text-[18px] font-normal transition-opacity hover:opacity-70"
		>
			<span>{$i18n.profile.history_action}</span>
			<span class="text-subtle font-sans text-[20px]" aria-hidden="true">›</span>
		</button>

		{#if $isArbitrator}
			<button
				type="button"
				onclick={async () => {
					await goto('/profile/arbitrator');
				}}
				class="text-default flex items-center justify-between border-b border-[var(--color-border-soft)] py-[14px] font-sans text-[18px] font-normal transition-opacity hover:opacity-70"
			>
				<span>{$i18n.profile.arbitrator_action}</span>
				<span class="text-subtle font-sans text-[20px]" aria-hidden="true">›</span>
			</button>
		{/if}

		<button
			type="button"
			onclick={async () => {
				await goto('/profile/admin');
			}}
			class="text-default flex items-center justify-between border-b border-[var(--color-border-soft)] py-[14px] font-sans text-[18px] font-normal transition-opacity hover:opacity-70"
		>
			<span>{$i18n.profile.admin_action}</span>
			<span class="text-subtle font-sans text-[20px]" aria-hidden="true">›</span>
		</button>

		<button
			type="button"
			onclick={() => (logoutOpen = true)}
			class="text-default flex items-center justify-between border-b border-[var(--color-border-soft)] py-[14px] font-sans text-[18px] font-normal transition-opacity hover:opacity-70"
		>
			<span>{$i18n.core.text.sign_out}</span>
			<span class="text-subtle font-sans text-[20px]" aria-hidden="true">›</span>
		</button>
	</nav>
</Sheet>

<AppBottomNav />

<LogoutConfirmModal open={logoutOpen} onclose={() => (logoutOpen = false)} />
