---
name: verify-gate
description: Run Gatefit's named verify gate (./ci-local.sh) before opening or updating a PR, and before claiming the harness or entitlement pack is green.
---

# Gatefit verify gate

Use this skill whenever you are about to open a PR, update a PR, or claim work is complete.

## Command

```bash
./ci-local.sh
```

Exit 0 is green. Treat any non-zero as blocking.

## What it covers today

The Stripe suite on this gate is S1–S12 (17 goldens). The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs. The core, Phase 2, and S1–S12 (17 goldens) stay free.

- Harness integrity (required agent files present; no OtoPilot-only detekt/iOS hooks or `deploy-ios` skill).
- Entitlement CLI: `gatefit adapter-check` (naive fails S1 / hardened passes S1).
- Hardened and SQLite S1–S6 goldens: `paid_grants_access`, `cancel_revokes_access`, `refund_revokes_access`, `trial_to_paid_grants`, `past_due_denies_until_recovery`, `duplicate_webhook_idempotent`.
- H6 YAML fixture scenarios: `seat_qty_vs_db_cap`, `cancel_at_period_end_keeps_access_until_end`, `upgrade_plus_cape_race` (time via fixture `period_end` / `now`, not wall clock).
- H7 YAML fixture scenarios: `dispute_revokes_or_flags`, `unpaid_after_retries_revokes` (dispute+clocks flake; fixtures only).
- Free S7–S12 YAML fixture scenarios: `trial_no_card`, `portal_downgrade_period_end_vs_immediate`, `entitlements_active_summary`, `trial_end_pause_resume_waits_for_paid`, `smart_retries_unpaid_then_paid_recovers`, `pause_collection_keeps_access_all_behaviors` (no license key, no Polar call; fixtures only).
- Bring-your-own-schema: `tests/fixtures/saas-starter/check.ts` runs S1–S12 against a Subscription-shaped sqlite table via `--schema`. No license call. An omitted dedupe mapping is a finding (exit 0). A mapped dedupe table that is absent from the database is an error (exit 1). The mapping does not add or alter tables.
- Free `gatefit check-my-webhook`: read-only, no network, not license-gated. A saas-starter-kit-shaped handler reports possible missing dedupe and ordering. A guarded handler reports no findings.
- Naive directory run must fail.
- Composite Action wraps `gatefit run` (repo-root `action.yml` plus nested `.github/actions/gatefit/action.yml`) and `docs/bring-your-adapter.md`.
- Packaging: publishable `gatefit` bin at the `package.json` version, `npm pack`, tarball `npx gatefit adapter-check`, `npm publish --dry-run` (no registry write; tarball has `bin/gatefit.js`, no `site/`, no secrets). `.github/workflows/publish.yml` is the tag publish path (OIDC, GitHub environment `npm`) and must not reference an npm token.
- Distribution honesty: README and docs say Docs site: live. Hosted at https://gatefit.io. npm is live (`npx gatefit`, https://www.npmjs.com/package/gatefit, `gatefit@0.10.0`, tag `v0.10.0`). The $49 one-time license is bought via the Polar Checkout Link (`buy.polar.sh/polar_cl_…`). The built site has no `/gatefit/` asset paths, includes reduced-motion CSS, and does not load an external font CDN. `scripts/deploy-site.sh` copies `site/dist` locally and refuses a dist whose CTA is not that kind of link. The release tag matches `package.json` (`CHANGELOG.md`, `docs/release-vX.Y.Z.md`); the gate does not create a git tag or GitHub Release.
- Starlight `site/` build (`npm ci` + `npm run build` in `site/`) and Polar CTA file check (plain `buy.polar.sh/polar_cl_…` link with `target="_blank"`, no checkout embed). Site is not access proof.
- `tests/entitlements/*.test.ts`.
- Live Test Clock lane is **not** part of this gate. Do not set `GATEFIT_LIVE_CLOCK`. See `docs/live-clock.md`.

## Merge

GitHub Actions `ci.yml` runs the same script (plus an Action dogfood job). A local green never overrides a GHA red. Never merge unless the user says **Merge it**. Edip OVERRIDE for GATEFIT-H8: GHA billing may skip — do not block this High on Actions. `pages.yml` builds `site/` on pushes to `main` and does not deploy. The live host is Cloudflare Pages.
