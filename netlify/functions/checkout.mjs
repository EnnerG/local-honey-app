import { SHOP, DEFAULT_PICKUP } from "../../public/shop.js";

const STRIPE_URL = "https://api.stripe.com/v1/checkout/sessions";
const STRIPE_VERSION = "2026-11-18.endive";

const back = (req, error) =>
  Response.redirect(new URL(`/?error=${error}`, req.url), 303);

// Short code the shopper shows at pickup. No look-alike characters (0/O, 1/I).
function orderCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "HNY-" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

// Only quantities come from the browser. Prices always come from shop.js.
export function readCart(form) {
  const cart = [];
  for (const product of SHOP.products) {
    const raw = String(form.get(`qty_${product.id}`) ?? "0").trim() || "0";
    if (!/^\d{1,3}$/.test(raw)) return { error: "quantity" };
    const quantity = Number(raw);
    if (quantity > product.max) return { error: "quantity" };
    if (quantity === 0) continue;
    if (product.soldOut) return { error: "soldout" };
    cart.push({ ...product, quantity });
  }
  return cart.length ? { cart } : { error: "empty" };
}

export function sessionParams(cart, origin, code, taxRateId) {
  const summary = cart.map((i) => `${i.quantity} x ${i.summary}`).join(", ");
  const p = new URLSearchParams({
    mode: "payment",
    success_url: `${origin}/thanks.html?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/?cancelled=1`,
    client_reference_id: code,
    "metadata[order_code]": code,
    "metadata[items]": summary,
    "payment_intent_data[description]": `${code} | PICKUP | ${summary}`,
    "payment_intent_data[metadata][order_code]": code,
    "payment_intent_data[metadata][items]": summary,
    "name_collection[individual][enabled]": "true",
    "phone_number_collection[enabled]": "true",
    "custom_fields[0][key]": "pickupnote",
    "custom_fields[0][type]": "text",
    "custom_fields[0][label][type]": "custom",
    "custom_fields[0][label][custom]": "Order note",
    "custom_fields[0][optional]": "true",
    "custom_text[submit][message]": SHOP.pickupDetails || DEFAULT_PICKUP,
  });
  // Wholesale buyers can give a business name.
  if (cart.some((i) => i.group === "wholesale")) {
    p.set("custom_fields[1][key]", "businessname");
    p.set("custom_fields[1][type]", "text");
    p.set("custom_fields[1][label][type]", "custom");
    p.set("custom_fields[1][label][custom]", "Business name (wholesale)");
    p.set("custom_fields[1][optional]", "true");
  }
  cart.forEach((item, n) => {
    const line = `line_items[${n}]`;
    p.set(`${line}[quantity]`, String(item.quantity));
    p.set(`${line}[price_data][currency]`, "usd");
    p.set(`${line}[price_data][unit_amount]`, String(item.priceCents));
    p.set(`${line}[price_data][product_data][name]`, item.stripeName);
    if (taxRateId) p.set(`${line}[tax_rates][0]`, taxRateId);
  });
  return p;
}

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  let form;
  try {
    form = await req.formData();
  } catch {
    return back(req, "quantity");
  }
  const { cart, error } = readCart(form);
  if (error) return back(req, error);

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return back(req, "setup");

  try {
    const res = await fetch(STRIPE_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Stripe-Version": STRIPE_VERSION,
      },
      body: sessionParams(cart, new URL(req.url).origin, orderCode(), process.env.STRIPE_TAX_RATE_ID),
    });
    const session = await res.json();
    if (!res.ok || !session.url) {
      console.error("Stripe error:", res.status, session.error?.message);
      return back(req, "checkout");
    }
    return Response.redirect(session.url, 303);
  } catch (err) {
    console.error("Checkout failed:", err.message);
    return back(req, "checkout");
  }
};

export const config = {
  path: "/api/checkout",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
