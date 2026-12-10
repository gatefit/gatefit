# Subscription sync example

A sqlite `subscriptions` table and a webhook shaped like the Vercel / Supabase subscription sample (`vercel/nextjs-subscription-payments`). One helper upserts the row for `customer.subscription.created`, `.updated`, `.deleted`, and `checkout.session.completed`.

This directory lives only in the gatefit repository. It is not a fork, and it does not push to any other repository.

The public sample stores the Stripe customer id on a `customers` table and uses the Stripe subscription id as the primary key. `--schema` looks up one customer and does not invent a subscription id, so this example keeps `customer_id` on the subscription row. Gatefit does not add columns.

The access check uses `gatefit run --schema` from a checkout of this repository. `--schema` and `check-my-webhook` are free since 0.9.0. npm `gatefit@0.10.0` is the current published package and includes those commands. Run them with `node bin/gatefit.js` from the checkout.

The $49 one-time Gatefit Indie License unlocks only chaos mode and the Polar and Paddle packs. The core, Phase 2, and S1–S12 (17 goldens) stay free. This example is on that free path. It does not read `GATEFIT_LICENSE_KEY`.

## What it runs

Sqlite file `subscription.sqlite`, created by `ci.sh`. No Postgres, no Stripe network call, and no secret. `reset` deletes every row in `subscriptions`. Use this file only as a disposable database.

`gatefit.schema.json` maps `status`, `price_id`, `quantity`, and the period columns. `status` is paid only for the exact string `active`. Dedupe and features are not mapped. Gatefit prints those findings and still exits 0 when the rows match. `quantity` is the seat count, so seats are stored.

The webhook checks the signature with a local HMAC (`lib/stripe.ts`, no Stripe SDK). It does not record the event id or compare event order. `customer.subscription.updated` falls through into `syncSubscription`, which upserts, so a missing row is inserted. `checkout.session.completed` uses that same helper, so the row is written before `invoice.paid`. `check-my-webhook` is read-only. It prints those four gaps as `possible` findings and exits 1. That exit is the expected demo. The example CI does not invoke the handler. Do not deploy this handler as the access check.

## Run

From this directory, after `npm ci` at the repository root (so `bin/gatefit.js` can load `tsx` and `better-sqlite3`):

```bash
bash ci.sh
```

`ci.sh` creates the sqlite file, runs S1–S12 (17 goldens), and scans the webhook. GitHub Actions runs the same script: [`.github/workflows/subscription-sync.yml`](../../.github/workflows/subscription-sync.yml).

Onboarding: [docs/onboarding.md](../../docs/onboarding.md). Mapping rules: [docs/bring-your-own-schema.md](../../docs/bring-your-own-schema.md). Webhook scan: [docs/check-my-webhook.md](../../docs/check-my-webhook.md).
