import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * package.json next to the Astro app is the site package (0.0.1).
 * Walk parents until the publishable package named gatefit.
 * @param {string} fromUrl import.meta.url of the caller
 */
export function repoPackageVersion(fromUrl) {
	let dir = path.dirname(fileURLToPath(fromUrl));
	for (let i = 0; i < 6; i++) {
		try {
			const parsed = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
			if (parsed.name === 'gatefit' && typeof parsed.version === 'string') return parsed.version;
		} catch {
			// not this directory
		}
		const parent = path.dirname(dir);
		if (parent === dir) break;
		dir = parent;
	}
	throw new Error('gatefit package.json not found');
}
