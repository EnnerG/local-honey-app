import { SHOP, DEFAULT_PICKUP, money } from "./shop.js";

const $ = (id) => document.getElementById(id);
let order = null;
try { order = JSON.parse(sessionStorage.getItem("honey-order")); } catch {}

if (!order?.code) {
  $("title").textContent = "No recent order found";
  $("detail").textContent = "If you just placed an order, it was sent. We will contact you. Otherwise, start a new order below.";
} else {
  $("title").textContent = "Thank you. Your order was sent.";
  $("detail").textContent = "Your order is confirmed once payment is received.";
  $("code").textContent = order.code;
  $("items").textContent = `${order.items}. Total ${money(order.total)}.`;
  $("pickup").textContent = SHOP.pickupDetails || DEFAULT_PICKUP;

  if (order.payment === "Pay at pickup") {
    $("payment").textContent = `You chose to pay at pickup. Please bring ${money(order.total)}.`;
  } else if (SHOP.paymentQr) {
    $("qr").src = SHOP.paymentQr;
    $("qr").hidden = false;
    $("payment").textContent = `Scan to pay ${money(order.total)}. ${SHOP.paymentNote}`.trim();
  } else {
    $("payment").textContent = "The payment QR code is coming soon. We will contact you with payment details, or you can pay at pickup.";
  }
  if (SHOP.contact) {
    $("contact").textContent = `Questions? ${SHOP.contact}`;
    $("contact").hidden = false;
  }
  $("receipt").hidden = false;
}
