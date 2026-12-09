import { SHOP, DEFAULT_PICKUP, money } from "./shop.js";

const $ = (id) => document.getElementById(id);
const id = new URLSearchParams(location.search).get("session_id");

function say(title, detail) {
  $("title").textContent = title;
  $("detail").textContent = detail;
}

try {
  if (!id) throw new Error("missing id");
  const res = await fetch(`/api/order?session_id=${encodeURIComponent(id)}`);
  const order = await res.json();
  if (!res.ok || !order.complete) throw new Error("not confirmed");

  say(
    order.paid ? "Thank you. Your order is paid." : "Order received. Payment is processing.",
    order.testMode ? "TEST ORDER: no real money was charged." : "",
  );
  $("code").textContent = order.orderCode;
  $("items").textContent = `${order.items}. Total ${money(order.totalCents)}.`;
  $("pickup").textContent = SHOP.pickupDetails || DEFAULT_PICKUP;
  if (SHOP.contact) {
    $("contact").textContent = `Questions? ${SHOP.contact}`;
    $("contact").hidden = false;
  }
  $("receipt").hidden = false;
  try { sessionStorage.removeItem("honey-cart"); } catch {}
} catch {
  say("We could not confirm this order", "If you were charged, keep your payment receipt and contact us before ordering again.");
}
