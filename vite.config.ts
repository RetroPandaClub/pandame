import adapter from '@sveltejs/adapter-static';
import { sveltekit, type Config } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(resolve('package.json'), 'utf-8'));

// SvelteKit's own options; vitest.config.ts reads them from here too.
export const kit: Config = {
	preprocess: vitePreprocess(),
	adapter: adapter({
		fallback: 'index.html',
		precompress: false
	}),
	version: {
		name: version
	},
	alias: {
		$lib: './src/lib',
		$declarations: './src/declarations',
		$routes: './src/routes',
		$satellite: './src/satellite',
		$root: './'
	}
};

/**
 * The canister IDs `icp` records when it deploys, so a build carries the real
 * ones instead of a hard-coded guess. It keeps those of a local network in its
 * cache, and those of mainnet in a file that is committed.
 *
 * An ID in the mapping wins over the same variable in `.env.local`, which
 * serves the canisters that `icp` does not deploy, such as escrow.
 */
const canisterIdsFromMapping = (mode: string): Record<string, string> => {
	// Everything that is not an explicit local build targets mainnet.
	const path =
		mode === 'development' || mode === 'skylab'
			? '.icp/cache/mappings/local.ids.json'
			: '.icp/data/mappings/ic.ids.json';

	// Nothing deployed there yet. The constants module says so when an ID is
	// needed, more clearly than a missing-file trace.
	if (!existsSync(resolve(path))) {
		return {};
	}

	const mapping: Record<string, string> = JSON.parse(readFileSync(resolve(path), 'utf-8'));

	return Object.fromEntries(
		Object.entries(mapping).map(([name, id]) => [
			`import.meta.env.VITE_${name.toUpperCase()}_CANISTER_ID`,
			JSON.stringify(id)
		])
	);
};

export default defineConfig(({ mode }) => ({
	plugins: [sveltekit(kit), tailwindcss()],
	server: {
		fs: {
			allow: ['.']
		},
		// Forward IC HTTP gateway calls to the local replica.
		// The browser-side agent dials `window.location.origin` in dev (see
		// `REPLICA_HOST` in `$lib/constants/app.constants.ts`), so its
		// `/api/v2/...` requests must be proxied here. Without it the agent
		// ends up calling the SvelteKit dev server, which 404s every
		// canister request.
		proxy: {
			'/api': {
				target: 'http://localhost:5987',
				changeOrigin: true
			}
		}
	},
	worker: {
		plugins: () => [sveltekit(kit)],
		format: 'es'
	},
	define: canisterIdsFromMapping(mode)
}));
