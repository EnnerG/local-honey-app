import { test } from "node:test";
import assert from "node:assert/strict";
import { SHOP } from "../public/shop.js";
import { readCart, totalCents, summarize, newCode } from "../public/order.js";

const read = (values) => readCart(values, SHOP.products);

test("an empty order is rejected", () => {
  assert.deepEqual(read({}), { error: "empty" });
  assert.deepEqual(read({ "16oz": "0", case: "0" }), { error: "empty" });
});

test("bad or oversized quantities are rejected", () => {
  for (const bad of ["-1", "1.5", "abc", "13", "99999"]) {
    assert.deepEqual(read({ "16oz": bad }), { error: "quantity" }, bad);
  }
  assert.deepEqual(read({ case: "11" }), { error: "quantity" });
  assert.deepEqual(read({ case: "0.5" }), { error: "quantity" });
});

test("bottles are $18 each and cases are $150 each", () => {
  const { cart } = read({ "16oz": "2", case: "1" });
  assert.equal(totalCents(cart), 2 * 1800 + 15000);
  assert.equal(totalCents(read({ case: "2" }).cart), 30000);
  assert.equal(totalCents(read({ "16oz": "12" }).cart), 21600);
});

test("the summary reads clearly in the email subject", () => {
  const { cart } = read({ "16oz": "3", case: "2" });
  assert.equal(summarize(cart), "3 x 16 oz bottle, 2 x case of 12 (wholesale)");
});

test("a sold-out option cannot be ordered", () => {
  const products = SHOP.products.map((p) => ({ ...p, soldOut: p.id === "case" }));
  assert.deepEqual(readCart({ case: "1" }, products), { error: "soldout" });
  assert.ok(readCart({ "16oz": "1" }, products).cart);
});

test("order codes look right and differ", () => {
  const codes = new Set(Array.from({ length: 200 }, () => newCode()));
  for (const c of codes) assert.match(c, /^HNY-[A-HJ-NP-Z2-9]{6}$/);
  assert.ok(codes.size > 195);
});
