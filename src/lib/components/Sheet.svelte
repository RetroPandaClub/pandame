<script lang="ts">
	import type { Snippet } from 'svelte';

	// The negative top margin slides the sheet under the BrandHeader.
	interface Props {
		children: Snippet;
		/** Default leaves room for the BottomNav; override per route. */
		paddingClass?: string;
		class?: string;
	}

	let {
		children,
		paddingClass = 'px-[19px] pt-[34px] pb-[120px]',
		class: extraClass = ''
	}: Props = $props();
</script>

<section
	class="bg-bg rounded-t-sheet vt-sheet relative mt-[-40px] flex flex-1 flex-col {paddingClass} {extraClass}"
>
	{@render children()}
</section>
