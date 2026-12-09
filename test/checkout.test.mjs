import { test } from "node:test";
import assert from "node:assert/strict";
import checkout from "../netlify/functions/checkout.mjs";
import order from "../netlify/functions/order.mjs";

const SITE = "https://example.netlify.app";
const post = (fields) =>
  new Request(`${SITE}/api/checkout`, { method: "POST", body: new URLSearchParams(fields) });
const location = async (fields) => (await checkout(post(fields))).headers.get("location");

function fakeStripe(t, body, ok = true) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, init });
    return Response.json(body, { status: ok ? 200 : 400 });
  });
  return calls;
}

test("rejects empty, bad and oversized quantities", async () => {
  assert.equal(await location({}), `${SITE}/?error=empty`);
  for (const bad of ["-1", "1.5", "abc", "13", "99999"]) {
    assert.equal(await location({ qty_16oz: bad }), `${SITE}/?error=quantity`, bad);
  }
});

test("explains when the Stripe key is missing", async () => {
  delete process.env.STRIPE_SECRET_KEY;
  assert.equal(await location({ qty_16oz: "1" }), `${SITE}/?error=setup`);
});

test("charges $18 per jar, ignoring prices and removed sizes sent by the browser", async (t) => {
  process.env.STRIPE_SECRET_KEY = "sk_test_fake";
  const calls = fakeStripe(t, { url: "https://checkout.stripe.com/c/pay/x" });
  const res = await checkout(post({ qty_16oz: "3", qty_32oz: "2", price: "1" }));
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("location"), "https://checkout.stripe.com/c/pay/x");
  const p = calls[0].init.body;
  assert.equal(p.get("line_items[0][quantity]"), "3");
  assert.equal(p.get("line_items[0][price_data][unit_amount]"), "1800");
  assert.equal(p.get("line_items[1][quantity]"), null);
  assert.match(p.get("payment_intent_data[description]"), /^HNY-[A-Z2-9]{6} \| PICKUP \| 3 x 16 oz bottle$/);
  assert.equal(p.get("success_url"), `${SITE}/thanks.html?session_id={CHECKOUT_SESSION_ID}`);
});

test("the removed 32 oz size cannot be ordered", async () => {
  assert.equal(await location({ qty_32oz: "1" }), `${SITE}/?error=empty`);
});

test("charges $150 per wholesale case, alone or with single bottles", async (t) => {
  process.env.STRIPE_SECRET_KEY = "sk_test_fake";
  const calls = fakeStripe(t, { url: "https://checkout.stripe.com/c/pay/z" });
  await checkout(post({ qty_case: "2" }));
  let p = calls[0].init.body;
  assert.equal(p.get("line_items[0][quantity]"), "2");
  assert.equal(p.get("line_items[0][price_data][unit_amount]"), "15000");
  assert.equal(p.get("custom_fields[1][key]"), "businessname");
  await checkout(post({ qty_16oz: "1", qty_case: "1" }));
  p = calls[1].init.body;
  assert.equal(p.get("line_items[0][price_data][unit_amount]"), "1800");
  assert.equal(p.get("line_items[1][price_data][unit_amount]"), "15000");
  await checkout(post({ qty_16oz: "1" }));
  assert.equal(calls[2].init.body.get("custom_fields[1][key]"), null);
});

test("enforces whole cases and the order limits", async () => {
  for (const bad of ["0.5", "11", "-1"]) {
    assert.equal(await location({ qty_case: bad }), `${SITE}/?error=quantity`, bad);
  }
});

test("adds the tax rate when one is set", async (t) => {
  process.env.STRIPE_SECRET_KEY = "sk_test_fake";
  process.env.STRIPE_TAX_RATE_ID = "txr_123";
  const calls = fakeStripe(t, { url: "https://checkout.stripe.com/c/pay/y" });
  await checkout(post({ qty_16oz: "1" }));
  assert.equal(calls[0].init.body.get("line_items[0][tax_rates][0]"), "txr_123");
  delete process.env.STRIPE_TAX_RATE_ID;
});

test("returns the shopper to the page if Stripe refuses", async (t) => {
  process.env.STRIPE_SECRET_KEY = "sk_test_fake";
  fakeStripe(t, { error: { message: "nope" } }, false);
  t.mock.method(console, "error", () => {});
  assert.equal(await location({ qty_16oz: "1" }), `${SITE}/?error=checkout`);
});

test("order lookup returns no personal details", async (t) => {
  process.env.STRIPE_SECRET_KEY = "sk_test_fake";
  fakeStripe(t, {
    status: "complete", payment_status: "paid", livemode: false, amount_total: 1800,
    metadata: { order_code: "HNY-ABC234", items: "1 x 16 oz" },
    customer_details: { email: "a@b.com", phone: "+15555550100" },
  });
  const res = await order(new Request(`${SITE}/api/order?session_id=cs_test_abcdefghij12345`));
  const text = await res.text();
  assert.match(text, /HNY-ABC234/);
  assert.doesNotMatch(text, /a@b\.com|5555550100/);
});

test("order lookup rejects malformed ids", async () => {
  const res = await order(new Request(`${SITE}/api/order?session_id=../../customers`));
  assert.equal(res.status, 400);
});
