# Gatefit v0.9.0

## Summary

Gatefit 0.9.0 adds `gatefit run --schema` (#57), `gatefit check-my-webhook` (#58), and the Prisma starter example (#59). Repository: https://github.com/gatefit/gatefit.

- `--schema` maps an existing access table and runs the free suite, S1–S12 (17 goldens). An omitted dedupe mapping is a finding and the run exits 0. A mapped dedupe table that is absent from the database is an error and the run exits 1. The mapping does not add or alter tables. It does not read `GATEFIT_LICENSE_KEY` and it does not call Polar.
- `check-my-webhook` reads a Stripe webhook handler and prints possible missing safeguards. It is read-only and offline. A line is a heuristic, not a verdict.
- `examples/prisma-starter` is a sqlite `Subscription` model shaped like the boxyhq/saas-starter-kit table. The example runs all 17 goldens via `--schema`, and the webhook scan reports the four expected possible gaps. Prisma is 6.12.0, the newest stable Prisma release whose `npm audit --audit-level=high` reports no high or critical advisories. Prisma 6.13.0 through 7.10.1 still pull `effect` <= 3.22.0 (GHSA-7589-6fvf-x4pw).

`check-my-webhook` prints paths from the real scan root, so a macOS `/var` prefix does not climb with `../`. `scripts/deploy-site.sh` creates a local dest that does not exist yet when `realpath` has no `-m`. `./ci-local.sh` treats an npm 11.12+ refusal of an already-published version during `npm publish --dry-run` as a non-write.

`--schema` and `check-my-webhook` are free since 0.9.0. The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs. The core, Phase 2, and S1–S12 (17 goldens) stay free. Those free checks do not read `GATEFIT_LICENSE_KEY` and do not call Polar. HTTP 200 is not access. The Stripe API version pin stays `2025-10-29.clover`.

npm `gatefit@0.8.0` is released (`npx gatefit`, https://www.npmjs.com/package/gatefit) and the annotated tag `v0.8.0` is cut. **This PR does not publish `0.9.0` and does not create the tag.** Cutting tag `v0.9.0` and approving the publish need Edip's explicit go. This PR does not deploy the docs site or the collector Worker.

## npm

After this PR merges to `main`, and only with Edip's explicit go, a human pushes the annotated tag `v0.9.0` on the merge SHA:

```bash
git tag -a v0.9.0 -m "v0.9.0"
git push origin v0.9.0
```

That push runs `.github/workflows/publish.yml`. The workflow fails when the tag without the leading `v` is not `package.json` `version`. It runs `npm test` and the tarball checks, then the publish job waits for approval on the GitHub environment `npm` and runs `npm publish --access public` with tokenless OIDC (trusted publishing). Provenance is automatic. The workflow does not read a registry token. `workflow_dispatch` runs the unit tests and tarball checks and does not publish.

`./ci-local.sh` runs `npm publish --dry-run`. It does not write the registry and it does not create this tag.

## After publish

- https://www.npmjs.com/package/gatefit shows `0.9.0` with provenance.
- In an empty directory, `npx gatefit@0.9.0 --version` prints `gatefit 0.9.0`, and `npx gatefit@0.9.0 adapter-check` exits 0.
- `npx gatefit@0.9.0 check-my-webhook --help` exits 0.
- `npx gatefit@0.9.0 run --suite paddle --adapter <path>` without `GATEFIT_LICENSE_KEY` exits non-zero and points at https://gatefit.io/#pricing.
- `npx gatefit@0.9.0 run --suite paid_grants_access --adapter <path>` exits 0 for a hardened adapter.
- A workflow with `uses: gatefit/gatefit@v0.9.0` resolves the tag.

## Collector Worker

No new Worker deploy and no new D1 migration are part of 0.9.0. The Worker deployed on 2026-11-08 from main `70faa3e` (version `ffb08bff`) already accepts every Stripe suite id, S1–S12 (17 goldens).

## Docs site

Cutting the tag does not deploy the site. `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` come from the environment. Do not paste them into this repo. The command is the one in `scripts/deploy-site.sh`.

## GitHub Action

Callers, once a human pushes the annotated tag:

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: "22"
- uses: gatefit/gatefit@v0.9.0
  with:
    adapter: src/your-access-adapter.ts
```

Nested path:

```yaml
- uses: gatefit/gatefit/.github/actions/gatefit@v0.9.0
  with:
    adapter: src/your-access-adapter.ts
```

Both paths wrap `gatefit run` via `scripts/action-run.sh`. Do not use `gatefit/gatefit/action.yml@…`.

## Not included

- No change to the license gate. The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs.
- A docs site deploy or a collector Worker deploy from this PR.
- Publishing `0.9.0`. A human creates the tag after merge.
