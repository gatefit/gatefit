/**
 * Build https://gatefit.io/sitemap.xml as a urlset with lastmod.
 * Starlight's sitemap integration writes sitemap-index.xml and sitemap-0.xml only.
 */

const SKIP = new Set(["404", "500"]);

function escapeXml(value) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

/**
 * @param {string} site origin, no path
 * @param {string} pathname route from the build, or a rooted path
 * @returns {string | null}
 */
export function pageLoc(site, pathname) {
	const origin = site.replace(/\/+$/, "");
	let path = String(pathname ?? "").trim();
	if (path.startsWith("http://") || path.startsWith("https://")) return null;
	path = path.replace(/^\/+/, "").replace(/\/+$/, "");
	if (SKIP.has(path)) return null;
	if (path === "") return `${origin}/`;
	return `${origin}/${path}/`;
}

/**
 * @param {string} site
 * @param {string[]} pathnames
 * @param {string} lastmod YYYY-MM-DD
 */
export function sitemapXml(site, pathnames, lastmod) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) {
		throw new Error(`sitemap lastmod must be YYYY-MM-DD, got ${lastmod}`);
	}
	const locs = [];
	for (const pathname of pathnames) {
		const loc = pageLoc(site, pathname);
		if (loc) locs.push(loc);
	}
	const unique = [...new Set(locs)].sort((a, b) => a.localeCompare(b));
	const body = unique
		.map(
			(loc) =>
				`  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
		)
		.join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
