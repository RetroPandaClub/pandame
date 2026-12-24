<script lang="ts">
	import { goto } from '$app/navigation';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import ArbitratorPool from '$lib/components/ArbitratorPool.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import BrandHeaderBackButton from '$lib/components/BrandHeaderBackButton.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import TreasuryCard from '$lib/components/TreasuryCard.svelte';
	import UserPrincipalBadge from '$lib/components/UserPrincipalBadge.svelte';
	import { i18n } from '$lib/stores/i18n.store';
</script>

<svelte:head>
	<title>{$i18n.admin.title} · {$i18n.layout.title}</title>
</svelte:head>

<AuthGuard />

<BrandHeader title={$i18n.admin.title} subtitle={$i18n.admin.subtitle}>
	{#snippet leading()}
		<BrandHeaderBackButton onclick={() => goto('/profile')} />
	{/snippet}

	{#snippet trailing()}
		<UserPrincipalBadge />
	{/snippet}
</BrandHeader>

<Sheet paddingClass="px-[19px] pt-[26px] pb-[120px]" class="gap-[20px]">
	<div
		class="border-warning/40 bg-warning/10 text-body2 text-default rounded-md border p-3"
		role="note"
	>
		{$i18n.admin.controller_warning}
	</div>

	<TreasuryCard />

	<ArbitratorPool />
</Sheet>

<AppBottomNav />
