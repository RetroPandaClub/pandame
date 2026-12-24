<script lang="ts">
	type Size = 'md' | 'xl';

	interface Props {
		src?: string;
		alt?: string;
		fallback?: string;
		size?: Size;
	}

	let { src, alt = '', fallback = '', size = 'md' }: Props = $props();

	// Each named size matches a real avatar archetype:
	//   md: 48 px, BrandHeader trailing
	//   xl: 122 px, big profile avatar overlapping the header seam
	const SIZE: Record<Size, string> = {
		md: 'h-12 w-12 text-body1',
		xl: 'h-[122px] w-[122px] text-h4'
	};

	let initials = $derived(
		fallback
			.trim()
			.split(/\s+/)
			.map((part) => part.charAt(0).toUpperCase())
			.slice(0, 2)
			.join('')
	);
</script>

<span
	class="border-border-soft bg-primary-light text-primary inline-flex items-center justify-center overflow-hidden rounded-full border font-bold {SIZE[
		size
	]}"
	aria-label={alt}
>
	{#if src}
		<img {src} {alt} class="h-full w-full object-cover" />
	{:else}
		<span aria-hidden="true">{initials || '·'}</span>
	{/if}
</span>
