// Failure modes for a local deploy dest, encoded before the guard:
// GATEFIT_DEPLOY_REPLACE=1 must not rsync --delete /tmp, /var, /var/tmp, or
// /etc, including the macOS /private forms realpath returns for those paths.
// A nested /tmp/gatefit-deploy-*/nested directory stays allowed.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.join(import.meta.dirname, "../..");
const script = path.join(root, "scripts/deploy-site.sh");

const REFUSED = ["/tmp", "/private/tmp", "/var/tmp", "/private/var", "/etc", "/private/etc"];

function fakeDist(): string {
  const dir = fs.mkdtempSync(path.join("/tmp", "gatefit-deploy-dist-"));
  fs.writeFileSync(
    path.join(dir, "index.html"),
    '<a href="https://buy.polar.sh/polar_cl_test">buy</a>\n',
  );
  return dir;
}

function deploy(dest: string, dist: string) {
  return spawnSync("bash", [script], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      GATEFIT_SITE_DIST: dist,
      GATEFIT_DEPLOY_TARGET: "local",
      GATEFIT_DEPLOY_DEST: dest,
      GATEFIT_DEPLOY_REPLACE: "1",
    },
  });
}

function output(result: { stdout?: string; stderr?: string }): string {
  return `${result.stdout ?? ""}${result.stderr ?? ""}`;
}

for (const dest of REFUSED) {
  test(`REPLACE=1 refuses ${dest}`, () => {
    const dist = fakeDist();
    try {
      const result = deploy(dest, dist);
      const text = output(result);
      assert.notEqual(result.status, 0, text);
      assert.match(text, /refusing/);
      assert.doesNotMatch(text, /deploy-site: ok/);
    } finally {
      fs.rmSync(dist, { recursive: true, force: true });
    }
  });
}

test("REPLACE=1 allows a nested /tmp/gatefit-deploy-*/nested dest", () => {
  const dist = fakeDist();
  const parent = fs.mkdtempSync("/tmp/gatefit-deploy-");
  const dest = path.join(parent, "nested");
  try {
    assert.match(dest, /^\/tmp\/gatefit-deploy-[^/]+\/nested$/);
    const result = deploy(dest, dist);
    const text = output(result);
    assert.equal(result.status, 0, text);
    assert.match(text, /deploy-site: ok/);
    assert.equal(
      fs.readFileSync(path.join(dest, "index.html"), "utf8"),
      fs.readFileSync(path.join(dist, "index.html"), "utf8"),
    );
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
    fs.rmSync(dist, { recursive: true, force: true });
  }
});
