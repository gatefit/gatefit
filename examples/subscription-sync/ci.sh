#!/usr/bin/env bash
# Subscription-sync example. No package install in this directory.
# The Gatefit run and the webhook scan stay on local files.
set -euo pipefail

example_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$example_dir/../.." && pwd)"
db="$example_dir/subscription.sqlite"

cleanup() {
  rm -f "$db" "${db}-journal"
}
trap cleanup EXIT

if [[ ! -d "$root/node_modules/tsx" || ! -d "$root/node_modules/better-sqlite3" ]]; then
  (cd "$root" && npm ci)
fi

node --input-type=module -e '
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const require = createRequire(pathToFileURL(process.argv[1]));
const Database = require("better-sqlite3");
const db = new Database(process.argv[2]);
db.exec(`
  CREATE TABLE subscriptions (
    customer_id TEXT PRIMARY KEY,
    status TEXT,
    price_id TEXT,
    quantity INTEGER,
    current_period_start INTEGER,
    current_period_end INTEGER,
    cancel_at INTEGER
  )
`);
db.close();
' "$root/package.json" "$db"

export GATEFIT_TELEMETRY=0
export DO_NOT_TRACK=1
unset GATEFIT_LIVE_CLOCK || true
unset GATEFIT_LICENSE_KEY || true
unset STRIPE_SECRET_KEY || true
unset STRIPE_API_KEY || true
unset STRIPE_WEBHOOK_SECRET || true
unset DATABASE_URL || true

cd "$example_dir"

set +e
run_out="$(node "$root/bin/gatefit.js" run --suite tests/entitlements/goldens --schema gatefit.schema.json 2>&1)"
run_code=$?
set -e
printf '%s\n' "$run_out"
if [[ "$run_code" -ne 0 ]]; then
  echo "subscription-sync: gatefit run exited ${run_code}" >&2
  exit "$run_code"
fi

expected="$(find "$root/tests/entitlements/goldens" -maxdepth 1 -name '*.yaml' | wc -l | tr -d ' ')"
passes="$(printf '%s\n' "$run_out" | grep -c '^gatefit: PASS ' || true)"
fails="$(printf '%s\n' "$run_out" | grep -c '^gatefit: FAIL ' || true)"
[[ "$fails" -eq 0 ]]
[[ "$passes" -eq "$expected" ]]
printf '%s\n' "$run_out" | grep -q 'event dedupe is not mapped'
printf '%s\n' "$run_out" | grep -q 'only: features'
if printf '%s\n' "$run_out" | grep -q 'seats, features'; then
  echo "subscription-sync: quantity was not mapped as seats" >&2
  exit 1
fi

set +e
scan="$(node "$root/bin/gatefit.js" check-my-webhook --dir "$example_dir" 2>&1)"
scan_code=$?
set -e
printf '%s\n' "$scan"
[[ "$scan_code" -eq 1 ]]
printf '%s\n' "$scan" | grep -q 'app/api/webhooks/route.ts'
printf '%s\n' "$scan" | grep -q 'possible missing event-id dedupe'
printf '%s\n' "$scan" | grep -q 'possible missing ordering guard'
printf '%s\n' "$scan" | grep -q 'possible update recreates a deleted row'
printf '%s\n' "$scan" | grep -q 'possible checkout completion writes the row'
if printf '%s\n' "$scan" | grep -q 'possible missing signature check'; then
  echo "subscription-sync: handler lost its signature check" >&2
  exit 1
fi
if printf '%s\n' "$scan" | grep -q 'possible status ignored on create'; then
  echo "subscription-sync: handler was flagged for ignoring status" >&2
  exit 1
fi
if printf '%s\n' "$scan" | grep -E -q '\b(bug|vulnerability|definitely)\b'; then
  echo "subscription-sync: scan claimed a definite defect" >&2
  exit 1
fi

echo "subscription-sync: pass (${passes} goldens, check-my-webhook reported the sync gaps)"
