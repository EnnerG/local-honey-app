import { SHOP, DEFAULT_PICKUP, money } from "./shop.js";

const $ = (id) => document.getElementById(id);
const form = $("order");
const message = $("message");
const payButton = form.querySelector(".pay");
const STORE = "honey-cart";

// Remembers the cart if the shopper backs out of the payment page.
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
  try { sessionStorage.setItem(STORE, JSON.stringify(cart)); } catch {}
  return total;
}

function show(text) {
  message.textContent = text;
  message.hidden = !text;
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
  if (e.target.matches("input")) e.target.value = clamp(e.target.value, Number(e.target.max));
  update();
});

form.addEventListener("submit", (e) => {
  if (update() === 0) {
    e.preventDefault();
    show(errors.empty);
    form.querySelector("input:not(:disabled)")?.focus();
    return;
  }
  payButton.disabled = true; // prevents double orders
  payButton.textContent = "Opening secure checkout…";
});

// Re-enable the button when the shopper returns with the Back button.
window.addEventListener("pageshow", () => {
  payButton.disabled = false;
  payButton.textContent = "Continue to payment";
  update();
});

const params = new URLSearchParams(location.search);
const errors = {
  empty: "Choose at least one bottle or case to continue.",
  quantity: "Please check your quantities and try again.",
  soldout: "Sorry, that option is sold out.",
  setup: "Online payment is not switched on yet. Please check back soon.",
  checkout: "We could not open checkout. You have not been charged. Please try again.",
};
if (params.has("error")) show(errors[params.get("error")] ?? errors.checkout);
else if (params.has("cancelled")) show("Checkout was not completed. Your selections are saved.");
