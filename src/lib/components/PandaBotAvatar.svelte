<script lang="ts">
	type Size = 'sm' | 'md' | 'lg';

	interface Props {
		size?: Size;
		ariaLabel?: string;
	}

	let { size = 'md', ariaLabel = 'PandaMe' }: Props = $props();

	const SIZE: Record<Size, string> = {
		sm: 'h-[40px] w-[40px]',
		md: 'h-[70px] w-[70px]',
		lg: 'h-[76px] w-[76px]'
	};
</script>

<!--
  The fill of the disc is intentional: slightly bluer than
  `--color-primary-light` so the disc stands out from the light
  sheet behind the chat.
-->
<figure
	class="bg-chat-bot-disc relative inline-flex shrink-0 items-center justify-center rounded-full {SIZE[
		size
	]}"
	aria-label={ariaLabel}
>
	<img src="/brand/panda.png" alt="" aria-hidden="true" class="h-full w-full object-contain p-2" />
</figure>
