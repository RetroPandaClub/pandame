<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onNavigate, type OnNavigate } from '$app/navigation';
	import Auth from '$lib/components/Auth.svelte';
	import DealsLoader from '$lib/components/DealsLoader.svelte';
	import DevAuth from '$lib/components/DevAuth.svelte';
	import TokensLoader from '$lib/components/TokensLoader.svelte';
	import { i18n } from '$lib/stores/i18n.store';
	import { isPageTransition } from '$lib/utils/view-transition.utils';
	// eslint-disable-next-line import-x/no-relative-parent-imports
	import '../app.css';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	$effect(() => {
		i18n.init();
	});

	let latestNavigation: OnNavigate | undefined;

	// The View Transition snapshots the old page, then waits for the new one to render.
	onNavigate((navigation) => {
		latestNavigation = navigation;

		if (!('startViewTransition' in document) || !isPageTransition(navigation)) {
			return;
		}

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				// A newer navigation (a quick back) started while the old page was being
				// captured. SvelteKit does not recheck after `onNavigate`, so resolving
				// would render this page over the newer one: leave it pending instead.
				if (latestNavigation !== navigation) {
					return;
				}
				resolve();
				// Aborted by a newer navigation: nothing to wait for.
				await navigation.complete.catch(() => undefined);
			});
		});
	});
</script>

<!-- Mobile-first phone shell: edge-to-edge on phones, centered 420 px
     "device frame" on tablet / desktop. Pages render directly inside —
     no global hero, footer or chrome. The inner frame uses `w-full`
     so it reliably fills its allotted width (rather than collapsing to
     the intrinsic width of flex children — which would skip absolute
     content like the welcome panda artwork). -->
<!-- Bottom safe-area is owned by the BottomNav (logged-in routes) or
     the page footer (WelcomeScreen) — adding it to the wash too makes
     the page taller than the viewport on iOS, which is where the
     few-pixel scroll on the home screen was coming from. -->
<div class="bg-bg-soft flex min-h-[100dvh] justify-center">
	<div class="bg-bg shadow-primary/10 flex min-h-[100dvh] w-full max-w-[420px] flex-col shadow-xl">
		{@render children()}
	</div>
</div>

<Auth />
<DevAuth />
<DealsLoader />
<TokensLoader />
