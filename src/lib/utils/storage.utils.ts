import { browser } from '$app/env';
import { nonNullish } from '@dfinity/utils';

export const set = <T>({ key, value }: { key: string; value: T }) => {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch (err: unknown) {
		// Only for preferences: the app works without what is stored here.
		console.error(err);
	}
};

export const del = ({ key }: { key: string }) => {
	try {
		localStorage.removeItem(key);
	} catch (err: unknown) {
		// Only for preferences: the app works without what is stored here.
		console.error(err);
	}
};

export const get = <T>({ key }: { key: string }): T | undefined => {
	try {
		const { [key]: value } = browser ? localStorage : ({ [key]: undefined } as unknown as Storage);
		return nonNullish(value) ? JSON.parse(value) : undefined;
	} catch (err: unknown) {
		// Only for preferences: the app works without what is stored here.
		console.error(err);
		return undefined;
	}
};
