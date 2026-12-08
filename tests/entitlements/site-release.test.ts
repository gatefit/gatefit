import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { repoPackageVersion } from "../../site/src/lib/repoVersion.mjs";
import { pageLoc, sitemapXml } from "../../site/src/lib/sitemapXml.mjs";

const root = path.join(import.meta.dirname, "../..");
const pkgVersion = (JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as { version: string }).version;

const LICENSE =
  "The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs. The core, Phase 2, and S1–S12 (17 goldens) stay free.";

const DEFINITION =
  "Gatefit is a free open-source CI check that makes sure paid access in your database stays correct when Stripe events arrive repeated, late or out of order.";

const JARGON = [
  /asserts/i,
  /entitlement/i,
  /\bgoldens?\b/i,
  /AccessAdapter/,
  /ugly/i,
  /S1[–-]S\d+/,
  /composite/i,
  /free-suite/i,
];

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function walk(rel: string, acc: string[]): void {
  const dir = path.join(root, rel);
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".astro") continue;
    const child = `${rel}/${entry.name}`;
    if (entry.isDirectory()) walk(child, acc);
    else acc.push(child);
  }
}

/** Living install/run copy. Changelog and release notes stay historical. */
export function surfaceFiles(): string[] {
  const files = [
    "README.md",
    "site/README.md",
    "tests/entitlements/goldens/README.md",
    ".cursor/skills/verify-gate/SKILL.md",
  ];
  walk("site/src", files);
  walk("examples", files);
  for (const name of fs.readdirSync(path.join(root, "docs"))) {
    if (!name.endsWith(".md") || name.startsWith("release-")) continue;
    files.push(`docs/${name}`);
  }
  return files.filter((rel) => /\.(md|mdx|astro)$/.test(rel));
}

/**
 * Versions a reader would treat as the install pin or the latest release.
 * Historical "first release" / "ships in" sentences are not pins.
 */
export function releasePins(text: string): string[] {
  const found: string[] = [];
  const patterns = [
    /gatefit@(\d+\.\d+\.\d+)/g,
    /@v(\d+\.\d+\.\d+)/g,
    /tag `v(\d+\.\d+\.\d+)`/gi,
    /`v(\d+\.\d+\.\d+)` is cut/g,
    /prints `gatefit (\d+\.\d+\.\d+)`/g,
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) found.push(match[1]);
  }
  return found;
}

function descriptionsOf(rel: string): string[] {
  const text = read(rel);
  if (rel.endsWith(".md") || rel.endsWith(".mdx")) {
    const fm = text.match(/^---\n([\s\S]*?)\n---/);
    if (!fm) return [];
    const desc = fm[1].match(/^description:\s*(.*)$/m)?.[1]?.trim() ?? "";
    return desc ? [desc] : [];
  }
  if (rel.endsWith(".astro")) {
    return [...text.matchAll(/name="description" content="([^"]*)"/g)].map((match) => match[1]);
  }
  return [];
}

test("a pin older than package.json is a release pin, and history is not", () => {
  const stale = releasePins(
    "npx gatefit@0.8.0\nnpm `gatefit@0.8.0` is released\nTag `v0.8.0` is cut\n`--version` prints `gatefit 0.8.0`.\ntag `v0.8.0`",
  );
  assert.ok(stale.length >= 4);
  assert.ok(stale.every((version) => version === "0.8.0"));
  assert.deepEqual(
    releasePins("0.8.0 is the first release that ships S10–S12. 0.5.2 is the first release that ships S7–S9. 0.8.0 adds free S10–S12 goldens. ships in 0.7.0."),
    [],
  );
  assert.deepEqual(new Set(releasePins("npx gatefit@0.9.0\nuses: gatefit/gatefit@v0.9.0\nTag `v0.9.0` is cut")), new Set(["0.9.0"]));
});

test("changelog and release notes stay outside the version guard", () => {
  const files = surfaceFiles();
  assert.equal(files.includes("CHANGELOG.md"), false);
  assert.equal(files.some((rel) => rel.startsWith("docs/release-")), false);
  assert.match(read("CHANGELOG.md"), /gatefit@0\.8\.0/);
  assert.match(read("docs/release-v0.8.0.md"), /npx gatefit@0\.8\.0/);
  assert.match(read("docs/release-v0.9.0.md"), /gatefit@0\.8\.0/);
});

test("site, docs, and README release pins match package.json", () => {
  const files = surfaceFiles();
  assert.ok(files.includes("README.md"));
  assert.ok(files.includes("site/src/content/docs/onboarding.md"));
  assert.ok(files.includes("docs/onboarding.md"));
  assert.ok(files.includes("site/src/content/docs/check-my-webhook.md"));
  assert.ok(files.includes("site/src/content/docs/bring-your-own-schema.md"));
  const behind: string[] = [];
  for (const rel of files) {
    const text = read(rel);
    for (const version of releasePins(text)) {
      if (version !== pkgVersion) behind.push(`${rel} pins ${version}`);
    }
    const missing = new RegExp(`gatefit@${pkgVersion.replaceAll(".", "\\.")}[^\\n]{0,120}does not include`, "i");
    assert.doesNotMatch(text, missing, `${rel} says ${pkgVersion} does not include a free command`);
  }
  assert.deepEqual(behind, []);
});

test("homepage softwareVersion is the gatefit package, not the site package", () => {
  const page = pathToFileURL(path.join(root, "site/src/pages/index.astro")).href;
  const sitePkg = pathToFileURL(path.join(root, "site/package.json")).href;
  assert.equal(repoPackageVersion(page), pkgVersion);
  assert.equal(repoPackageVersion(sitePkg), pkgVersion);
  assert.notEqual(pkgVersion, "0.0.1");
});

test("homepage states what Gatefit is and links the free commands", () => {
  const index = read("site/src/pages/index.astro");
  assert.ok(index.includes(DEFINITION));
  assert.match(index, /href="\/onboarding\/"/);
  assert.match(index, /href="\/check-my-webhook\/"/);
  assert.match(index, /href="\/bring-your-own-schema\/"/);
  assert.match(index, /rel="canonical" href="https:\/\/gatefit\.io\/"/);
  assert.match(index, /application\/ld\+json/);
  assert.match(index, /SoftwareApplication/);
  assert.match(index, /price: '0'/);
  assert.doesNotMatch(index, /price: '49'|price: "49"/);
  assert.doesNotMatch(index, /sk_live|polar_oat_|BEGIN [A-Z ]*PRIVATE KEY/);
  assert.match(index, /Unlocks chaos mode, Polar and Paddle packs/);
});

test("meta descriptions stay in plain words", () => {
  const files = surfaceFiles().filter((rel) => rel.startsWith("site/src/content/docs/") || rel.startsWith("site/src/pages/"));
  const described = files.flatMap((rel) => descriptionsOf(rel).map((description) => ({ rel, description })));
  assert.ok(described.length >= 10);
  for (const { rel, description } of described) {
    for (const jargon of JARGON) assert.doesNotMatch(description, jargon, `${rel} description: ${description}`);
    assert.ok(description.length <= 170, `${rel} description is ${description.length} chars`);
  }
  const config = read("site/astro.config.mjs");
  const siteDescription = config.match(/description:\s*\n\s*'([^']+)'/)?.[1] ?? "";
  assert.ok(siteDescription.length > 0, "starlight description missing");
  for (const jargon of JARGON) assert.doesNotMatch(siteDescription, jargon, "astro.config description");
});

test("robots.txt names sitemap.xml and every custom page has one canonical", () => {
  const robots = read("site/public/robots.txt");
  assert.match(robots, /^Sitemap: https:\/\/gatefit\.io\/sitemap\.xml$/m);
  for (const rel of ["site/src/pages/index.astro", "site/src/pages/contact.astro", "site/src/pages/status.astro", "site/src/pages/polar.astro"]) {
    const text = read(rel);
    assert.match(text, /rel="canonical" href="https:\/\/gatefit\.io/, rel);
    assert.equal((text.match(/rel="canonical"/g) ?? []).length, 1, rel);
  }
});

test("sitemap.xml is a urlset with lastmod, not only an index", () => {
  assert.equal(pageLoc("https://gatefit.io", "/"), "https://gatefit.io/");
  assert.equal(pageLoc("https://gatefit.io", "onboarding/"), "https://gatefit.io/onboarding/");
  assert.equal(pageLoc("https://gatefit.io", "/404/"), null);
  assert.equal(pageLoc("https://gatefit.io", "https://evil.example/"), null);
  const xml = sitemapXml(
    "https://gatefit.io",
    ["/", "/onboarding/", "check-my-webhook", "/bring-your-own-schema/", "/404/", "a&b"],
    "2026-12-08",
  );
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.doesNotMatch(xml, /<sitemapindex/);
  assert.match(xml, /<loc>https:\/\/gatefit\.io\/<\/loc>\n\s*<lastmod>2026-12-08<\/lastmod>/);
  assert.match(xml, /<loc>https:\/\/gatefit\.io\/onboarding\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/gatefit\.io\/check-my-webhook\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/gatefit\.io\/bring-your-own-schema\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/gatefit\.io\/a&amp;b\/<\/loc>/);
  assert.doesNotMatch(xml, /404/);
  assert.throws(() => sitemapXml("https://gatefit.io", ["/"], "yesterday"));
});

test("license copy is unchanged on the pages that state it", () => {
  for (const rel of [
    "README.md",
    "docs/license.md",
    "docs/onboarding.md",
    "site/src/content/docs/onboarding.md",
    "site/src/content/docs/check-my-webhook.md",
    "site/src/content/docs/bring-your-own-schema.md",
    "site/src/pages/contact.astro",
  ]) {
    assert.ok(read(rel).includes(LICENSE), rel);
  }
});
