// Order logic with no page code in it, so it can be tested on its own.
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alikes (0/O, 1/I)

export function newCode(random = crypto) {
  const bytes = random.getRandomValues(new Uint8Array(6));
  return "HNY-" + Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

// values: { productId: "quantity text" }. Returns { cart } or { error }.
export function readCart(values, products) {
  const cart = [];
  for (const product of products) {
    const raw = String(values[product.id] ?? "0").trim() || "0";
    if (!/^\d{1,3}$/.test(raw)) return { error: "quantity" };
    const quantity = Number(raw);
    if (quantity > product.max) return { error: "quantity" };
    if (quantity === 0) continue;
    if (product.soldOut) return { error: "soldout" };
    cart.push({ ...product, quantity });
  }
  return cart.length ? { cart } : { error: "empty" };
}

export const totalCents = (cart) => cart.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
export const summarize = (cart) => cart.map((i) => `${i.quantity} x ${i.summary}`).join(", ");
