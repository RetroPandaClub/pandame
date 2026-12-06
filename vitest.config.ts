import { sveltekit } from '@sveltejs/kit/vite';
import type { UserConfig } from 'vite';
import { defineConfig } from 'vitest/config';
import { kit } from './vite.config';

export default defineConfig((): UserConfig => ({
	plugins: [sveltekit(kit)],
	test: {
		globals: true,
		environment: 'jsdom',
		include: ['./src/**/*.{test,spec}.?(c|m)[jt]s?(x)']
	}
}));
