<script lang="ts">
	import type { Snippet } from 'svelte';
	import PandaBotAvatar from '$lib/components/PandaBotAvatar.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<!-- What the bot says; the user answers with `ChatChoiceRow`. The flat corner
     tucks into the side of the avatar. -->
<div class="flex w-full items-end justify-start gap-[18px]">
	<PandaBotAvatar />

	<div
		class="text-link-purple shadow-bubble motion-safe:animate-pop bg-bubble-bot max-w-[78%] origin-bottom-left rounded-tl-[50px] rounded-tr-[26px] rounded-br-[26px] rounded-bl-none pt-[20px] pr-[12px] pb-[14px] pl-[32px] font-sans text-[16px] leading-[1.4] font-light"
	>
		{@render children()}
	</div>
</div>
