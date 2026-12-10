import { constructEvent, type StripeEvent } from "../../../lib/stripe";

/**
 * Shaped like the Vercel / Supabase subscription webhook
 * (vercel/nextjs-subscription-payments): one helper writes the subscription
 * row for created, updated, deleted, and checkout completion. Original text.
 * The signature is checked. The event id is not stored. Event order is not
 * compared. The helper upserts, including when the stored row is missing.
 */

type Row = {
  customer_id: string;
  status: string;
  price_id: string;
  quantity: number | null;
};

const rows = new Map<string, Row>();

const db = {
  async upsert(row: Row): Promise<void> {
    rows.set(row.customer_id, row);
  },
};

function priceId(object: Record<string, unknown>): string {
  const items = object.items as { data?: Array<{ price?: { id?: string } }> } | undefined;
  const id = items?.data?.[0]?.price?.id;
  return typeof id === "string" ? id : "";
}

function customerOf(object: Record<string, unknown>): string {
  const customer = object.customer;
  return typeof customer === "string" ? customer : "";
}

async function syncSubscription(event: StripeEvent): Promise<void> {
  const object = event.data.object;
  const customerId = customerOf(object);
  if (!customerId) return;
  const status = typeof object.status === "string" ? object.status : "";
  const quantity = typeof object.quantity === "number" ? object.quantity : null;
  await db.upsert({
    customer_id: customerId,
    status,
    price_id: priceId(object),
    quantity,
  });
}

export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  if (!signature || !secret) return new Response("missing signature", { status: 400 });

  let event: StripeEvent;
  try {
    event = constructEvent(raw, signature, secret);
  } catch {
    return new Response("bad signature", { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "checkout.session.completed":
      await syncSubscription(event);
      break;
    default:
      break;
  }
  return new Response(JSON.stringify({ received: true }));
}
