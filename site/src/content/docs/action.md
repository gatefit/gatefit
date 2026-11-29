---
title: GitHub Action
description: Run the Gatefit access checks from a composite Action. The Action stays free.
---

The Action is at the Gatefit repo root (`action.yml`). It wraps `gatefit run`. The Action is free.

## Use it

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: "22"
- uses: gatefit/gatefit@v0.9.0
  with:
    adapter: src/your-access-adapter.ts
```

The nested path also works:

```yaml
- uses: gatefit/gatefit/.github/actions/gatefit@v0.9.0
  with:
    adapter: src/your-access-adapter.ts
```

`adapter` is a path in **your** repo. The bundled access checks are the default suite: S1–S12 (17 goldens). npm `gatefit@0.8.0` is released and tag `v0.8.0` is cut. This repository is `0.9.0`. The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs. The core, Phase 2, and S1–S12 (17 goldens) stay free.

## Rules

- Do not set `GATEFIT_LIVE_CLOCK` on the named verify workflow.
- Do not use `sk_live`.
- Never treat Stripe HTTP 200 as proof of access.

Publish / tag checklist: [docs/publish.md](https://github.com/gatefit/gatefit/blob/main/docs/publish.md) in the repo.
