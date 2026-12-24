<script lang="ts">
	import InfoIcon from '$lib/components/icons/InfoIcon.svelte';

	interface Props {
		label: string;
		href: string;
	}

	let { label, href }: Props = $props();
</script>

<!--
  Footer-style help link: 24 × 24 info icon + Poppins Light 15 px /
  lh 1.49 in `--color-link-purple`, with `gap-[6px]` between them.
-->
<a
	{href}
	class="text-link-purple inline-flex items-end gap-[6px] font-sans text-[15px] leading-[1.49] font-light hover:underline"
	target="_blank"
	rel="noopener noreferrer"
>
	<span class="flex h-[24px] w-[24px] items-center justify-center">
		<InfoIcon />
	</span>
	<span>{label}</span>
</a>
