// Confirms with Stripe that an order was really paid before the thank-you page says so.
// Returns no names, emails or phone numbers.
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export default async (req) => {
  const id = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id)) return reply({ error: "invalid" }, 400);

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return reply({ error: "setup" }, 500);

  try {
    const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, {
      headers: { Authorization: `Bearer ${key}`, "Stripe-Version": "2026-11-18.endive" },
    });
    const s = await res.json();
    if (!res.ok || !s.metadata?.order_code) return reply({ error: "notfound" }, 404);
    return reply({
      complete: s.status === "complete",
      paid: s.payment_status === "paid",
      orderCode: s.metadata.order_code,
      items: s.metadata.items,
      totalCents: s.amount_total,
      testMode: s.livemode === false,
    });
  } catch (err) {
    console.error("Order lookup failed:", err.message);
    return reply({ error: "unavailable" }, 502);
  }
};

export const config = {
  path: "/api/order",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
