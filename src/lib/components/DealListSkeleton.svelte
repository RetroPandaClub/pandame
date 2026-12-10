<script lang="ts">
	import { i18n } from '$lib/stores/i18n.store';

	// Three placeholders fill the first screen of a phone without suggesting a count.
	const PLACEHOLDERS = [0, 1, 2] as const;
</script>

<p class="sr-only" aria-live="polite">{$i18n.core.text.loading}</p>

<ul class="flex flex-col gap-[16px]" aria-hidden="true" data-tid="deal-list-skeleton">
	{#each PLACEHOLDERS as placeholder (placeholder)}
		<li
			class="bg-bg-elevated shadow-deal-card flex flex-col gap-[12px] rounded-[10px] p-[11px] pb-[16px] motion-safe:animate-pulse"
		>
			<span class="bg-border-soft block h-[24px] rounded-[4px]"></span>
			<span class="bg-border-soft mx-[7px] block h-[12px] rounded-full"></span>
			<span class="bg-border-soft mx-[7px] block h-[12px] w-1/2 rounded-full"></span>
		</li>
	{/each}
</ul>
