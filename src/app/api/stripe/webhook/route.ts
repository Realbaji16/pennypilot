import { NextResponse } from "next/server";

/**
 * Stripe webhook endpoint — wire up when you add SaaS billing.
 * Set STRIPE_WEBHOOK_SECRET and verify signatures before processing events.
 *
 * @see https://docs.stripe.com/webhooks
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 501 });
  }

  const body = await request.text();
  // TODO: stripe.webhooks.constructEvent(body, sig, secret)
  console.info("[stripe:webhook] received event", body.slice(0, 120));
  return NextResponse.json({ received: true });
}
