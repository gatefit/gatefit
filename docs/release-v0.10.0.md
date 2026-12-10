# Gatefit v0.10.0

## Summary

Gatefit 0.10.0 adds `examples/subscription-sync` (#63), fixes `check-my-webhook` paths on macOS and the local deploy script (#62), and ships canonical URLs, `sitemap.xml`, and a robots Sitemap line (#61). Repository: https://github.com/gatefit/gatefit.

- `examples/subscription-sync` maps a `subscriptions` table (`status`, `quantity`, period columns) and a webhook shaped like the Vercel / Supabase subscription sample. `check-my-webhook` follows a shared upsert through a fall-through case, and reports `checkout.session.completed` when that helper writes the row. A checkout case that only remembers a customer stays quiet. The signature helper is not treated as a row write.
- `check-my-webhook` prints paths from the real scan root. On macOS, `path.resolve` leaves a `/var` prefix while the walk records `/private/var`, so every file was a `../` climb.
- `scripts/deploy-site.sh` creates a local dest that does not exist yet when `realpath` has no `-m`. It refuses `/tmp`, `/var`, `/var/tmp`, `/etc`, and the macOS `/private` forms of those paths, including when `GATEFIT_DEPLOY_REPLACE=1`. A nested directory such as `/tmp/gatefit-deploy-*/nested` is still allowed.
- `./ci-local.sh` treats an npm 11.12+ refusal of an already-published version during `npm publish --dry-run` as a non-write. The `(dry-run)` marker is required when that command exits 0.
- Site: living pages pin the package version. The built site serves one canonical URL per page, a `sitemap.xml` urlset with `lastmod`, and a robots Sitemap line.

`--schema` and `check-my-webhook` stay free. The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs. The core, Phase 2, and S1–S12 (17 goldens) stay free. Those free checks do not read `GATEFIT_LICENSE_KEY` and do not call Polar. HTTP 200 is not access. The Stripe API version pin stays `2025-10-29.clover`.

npm `gatefit@0.9.0` is released (`npx gatefit`, https://www.npmjs.com/package/gatefit) and the annotated tag `v0.9.0` is cut. **This PR does not publish `0.10.0` and does not create the tag.** Cutting tag `v0.10.0` and approving the publish need Edip's explicit go. This PR does not deploy the docs site or the collector Worker.

## npm

After this PR merges to `main`, and only with Edip's explicit go, a human pushes the annotated tag `v0.10.0` on the merge SHA:

```bash
git tag -a v0.10.0 -m "v0.10.0"
git push origin v0.10.0
```

That push runs `.github/workflows/publish.yml`. The workflow fails when the tag without the leading `v` is not `package.json` `version`. It runs `npm test` and the tarball checks, then the publish job waits for approval on the GitHub environment `npm` and runs `npm publish --access public` with tokenless OIDC (trusted publishing). Provenance is automatic. The workflow does not read a registry token. `workflow_dispatch` runs the unit tests and tarball checks and does not publish.

`./ci-local.sh` runs `npm publish --dry-run`. It does not write the registry and it does not create this tag.

## After publish

- https://www.npmjs.com/package/gatefit shows `0.10.0` with provenance.
- In an empty directory, `npx gatefit@0.10.0 --version` prints `gatefit 0.10.0`, and `npx gatefit@0.10.0 adapter-check` exits 0.
- `npx gatefit@0.10.0 check-my-webhook --help` exits 0.
- `npx gatefit@0.10.0 run --suite paddle --adapter <path>` without `GATEFIT_LICENSE_KEY` exits non-zero and points at https://gatefit.io/#pricing.
- `npx gatefit@0.10.0 run --suite paid_grants_access --adapter <path>` exits 0 for a hardened adapter.
- A workflow with `uses: gatefit/gatefit@v0.10.0` resolves the tag.

## Collector Worker

No new Worker deploy and no new D1 migration are part of 0.10.0. The Worker deployed on 2026-11-08 from main `70faa3e` (version `ffb08bff`) already accepts every Stripe suite id, S1–S12 (17 goldens).

## Docs site

Cutting the tag does not deploy the site. `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` come from the environment. Do not paste them into this repo. The command is the one in `scripts/deploy-site.sh`.

## GitHub Action

Callers, once a human pushes the annotated tag:

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: "22"
- uses: gatefit/gatefit@v0.10.0
  with:
    adapter: src/your-access-adapter.ts
```

Nested path:

```yaml
- uses: gatefit/gatefit/.github/actions/gatefit@v0.10.0
  with:
    adapter: src/your-access-adapter.ts
```

Both paths wrap `gatefit run` via `scripts/action-run.sh`. Do not use `gatefit/gatefit/action.yml@…`.

## Not included

- No change to the license gate. The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs.
- A docs site deploy or a collector Worker deploy from this PR.
- Publishing `0.10.0`. A human creates the tag after merge.
