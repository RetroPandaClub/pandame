<script lang="ts">
	import { formatBadgeCount } from '$lib/utils/format.utils';

	interface Props {
		count: number;
	}

	let { count }: Props = $props();
</script>

<!-- Decorative: the owner puts the exact count in its accessible name. -->
{#if count > 0}
	<span
		aria-hidden="true"
		class="bg-danger text-default-inverse flex h-[16px] min-w-[16px] items-center justify-center rounded-full px-[4px] font-sans text-[10px] leading-none font-semibold"
	>
		{formatBadgeCount(count)}
	</span>
{/if}
