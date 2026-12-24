<script lang="ts">
	import { dev } from '$app/env';
	import { isDevBypass } from '$lib/env/app.env';
	import { userStore } from '$lib/stores/user.store';
	import type { User } from '$lib/types/user';

	// Dev-only auth bypass; tree-shaken out of prod by `dev`. Set
	// synchronously here (not in `onMount`) so AuthGuard sees the
	// user before its first redirect-on-mount fires.
	// Usage: `npm run dev` → http://localhost:5173/?dev=1
	const MOCK_USER: User = {
		key: 'aaaaa-aa',
		owner: 'aaaaa-aa'
	};

	if (dev && isDevBypass()) {
		userStore.set(MOCK_USER);
	}
</script>
