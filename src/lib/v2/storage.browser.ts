// The only v2 file that touches localStorage.

import { KEY_ROOT, type StorageAdapter } from './storage';

export function localStorageAdapter(): StorageAdapter {
	return {
		get: (k) => {
			try {
				return localStorage.getItem(k);
			} catch {
				return null;
			}
		},
		set: (k, v) => {
			try {
				localStorage.setItem(k, v);
			} catch {
				/* quota or private mode: practice data is disposable */
			}
		},
		remove: (k) => {
			try {
				localStorage.removeItem(k);
			} catch {
				/* ignore */
			}
		},
		keys: () => {
			const out: string[] = [];
			try {
				for (let i = 0; i < localStorage.length; i++) {
					const k = localStorage.key(i);
					if (k && k.startsWith(KEY_ROOT)) out.push(k);
				}
			} catch {
				/* ignore */
			}
			return out;
		}
	};
}
