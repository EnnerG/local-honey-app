import { SHOP, DEFAULT_PICKUP, money } from "./shop.js";
import { readCart, totalCents, summarize, newCode } from "./order.js";

const $ = (id) => document.getElementById(id);
const form = $("order");
const message = $("message");
const payButton = form.querySelector(".pay");
const STORE = "honey-cart";
const BUTTON_TEXT = "Place order";

// Remembers the cart if the shopper reloads or comes back.
let saved = {};
try { saved = JSON.parse(sessionStorage.getItem(STORE)) ?? {}; } catch {}

const clamp = (value, max) => Math.min(max, Math.max(0, Math.floor(Number(value) || 0)));

for (const p of SHOP.products) {
  const li = document.createElement("li");
  li.className = `product product-${p.group}`;
  li.innerHTML = `
    <span class="hex" aria-hidden="true"><b></b><span></span></span>
    <div class="info"><label for="qty_${p.id}"></label><span class="note"></span></div>
    <div class="stepper">
      <button type="button" data-step="-1" aria-label="Remove one ${p.unit}">&minus;</button>
      <input id="qty_${p.id}" name="qty_${p.id}" type="number" inputmode="numeric" min="0" max="${p.max}" step="1" value="0">
      <button type="button" data-step="1" aria-label="Add one ${p.unit}">+</button>
    </div>`;
  li.querySelector(".hex b").textContent = p.badge[0];
  li.querySelector(".hex span").textContent = p.badge[1];
  li.querySelector("label").textContent = p.group === "wholesale" ? `${p.title}, ${money(p.priceCents)}` : p.title;
  li.querySelector(".note").textContent = p.soldOut ? "Sold out" : p.note;
  const input = li.querySelector("input");
  if (p.soldOut) {
    li.classList.add("sold-out");
    li.querySelectorAll("input, button").forEach((el) => (el.disabled = true));
  } else {
    input.value = clamp(saved[p.id], p.max);
  }
  $(p.group).append(li);
}

$("pickup").textContent = SHOP.pickupDetails || DEFAULT_PICKUP;
if (SHOP.contact) {
  $("contact").textContent = `Questions? ${SHOP.contact}`;
  $("contact").hidden = false;
}

const quantities = () => Object.fromEntries(SHOP.products.map((p) => [p.id, $(`qty_${p.id}`).value]));

function update() {
  let total = 0;
  const cart = {};
  for (const p of SHOP.products) {
    const input = $(`qty_${p.id}`);
    const quantity = clamp(input.value, p.max);
    total += quantity * p.priceCents;
    cart[p.id] = quantity;
    const [minus, plus] = input.parentElement.querySelectorAll("button");
    minus.disabled = p.soldOut || quantity === 0;
    plus.disabled = p.soldOut || quantity === p.max;
    input.closest("li").classList.toggle("chosen", quantity > 0);
  }
  $("total").value = money(total);
  $("biz").hidden = !(cart.case > 0);
  try { sessionStorage.setItem(STORE, JSON.stringify(cart)); } catch {}
}

const errors = {
  empty: "Choose at least one bottle or case to continue.",
  quantity: "Please check your quantities and try again.",
  soldout: "Sorry, that option is sold out.",
  send: "We could not send your order. Please check your connection and try again.",
};

function show(text) {
  message.textContent = text;
  message.hidden = !text;
  if (text) message.scrollIntoView({ block: "center", behavior: "smooth" });
}

form.addEventListener("click", (e) => {
  const button = e.target.closest("[data-step]");
  if (!button) return;
  const input = button.parentElement.querySelector("input");
  input.value = clamp(Number(input.value) + Number(button.dataset.step), Number(input.max));
  show("");
  update();
});
form.addEventListener("input", () => { show(""); update(); });
form.addEventListener("change", (e) => {
  if (e.target.matches('input[type="number"]')) e.target.value = clamp(e.target.value, Number(e.target.max));
  update();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault(); // the browser has already checked the required details
  const { cart, error } = readCart(quantities(), SHOP.products);
  if (error) return show(errors[error]);

  const code = newCode();
  const items = summarize(cart);
  const total = totalCents(cart);
  form.elements.order_code.value = code;
  form.elements.order_items.value = items;
  form.elements.order_total.value = money(total);
  form.elements.subject.value = `Local Honey order ${code}: ${items}, ${money(total)}`;

  payButton.disabled = true; // prevents double orders
  payButton.textContent = "Sending your order…";
  try {
    const res = await fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(new FormData(form)).toString(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    try {
      sessionStorage.setItem("honey-order", JSON.stringify({
        code, items, total, payment: form.elements.payment_choice.value,
      }));
      sessionStorage.removeItem(STORE);
    } catch {}
    location.assign("thanks.html");
  } catch {
    payButton.disabled = false;
    payButton.textContent = BUTTON_TEXT;
    show(errors.send);
  }
});

// Re-enable the button when the shopper returns with the Back button.
window.addEventListener("pageshow", () => {
  payButton.disabled = false;
  payButton.textContent = BUTTON_TEXT;
  update();
});
update();
