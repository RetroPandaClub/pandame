<script lang="ts" generics="T extends string">
	import CountBadge from '$lib/components/CountBadge.svelte';

	interface Tab {
		id: T;
		label: string;
		disabled?: boolean;
		// Shown as a `CountBadge`; pair it with an `ariaLabel` that carries the exact count.
		count?: number;
		ariaLabel?: string;
	}

	interface Props {
		tabs: readonly Tab[];
		value: T;
		onchange?: (next: T) => void;
		ariaLabel?: string;
	}

	let { tabs, value = $bindable(), onchange = () => {}, ariaLabel = 'Tabs' }: Props = $props();

	let selectedIndex = $derived(tabs.findIndex((tab) => tab.id === value));

	const select = (id: T) => () => {
		value = id;
		onchange(id);
	};
</script>

<!--
  Outer container is a full pill — `rounded-[20px]` collapses to a
  capsule at the 34 px active-pill height we render. The thin
  white-15% border keeps it visible against the purple BrandHeader
  without competing with the active tab chip. Equal-width columns let
  the one active pill spring between tabs by its index alone.
-->
<div
	role="tablist"
	aria-label={ariaLabel}
	class="relative inline-grid auto-cols-fr grid-flow-col items-center rounded-full border border-white/15 bg-transparent"
>
	{#if selectedIndex >= 0}
		<span
			aria-hidden="true"
			class="bg-bg rounded-tab ease-spring absolute inset-y-0 left-0 transition-transform duration-(--spring-duration) motion-reduce:transition-none"
			style:width="{100 / tabs.length}%"
			style:transform="translateX({selectedIndex * 100}%)"
		></span>
	{/if}
	{#each tabs as tab (tab.id)}
		{@const active = value === tab.id}
		<button
			type="button"
			role="tab"
			aria-selected={active}
			aria-label={tab.ariaLabel}
			disabled={tab.disabled}
			onclick={select(tab.id)}
			class="rounded-tab font-serif-ui press-spring relative flex h-[34px] min-w-[120px] items-center justify-center gap-[6px] px-[20px] text-[11.85px] font-medium tracking-[-0.237px] {active
				? 'text-default'
				: 'text-default-inverse/90 hover:text-default-inverse'} {tab.disabled
				? 'cursor-not-allowed opacity-40'
				: ''}"
		>
			{tab.label}
			{#if tab.count !== undefined}
				<CountBadge count={tab.count} />
			{/if}
		</button>
	{/each}
</div>
