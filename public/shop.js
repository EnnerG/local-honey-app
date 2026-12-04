// THE ONLY FILE YOU NEED TO EDIT for prices, pickup details and stock.
// The order page and the checkout both read from here.
export const SHOP = {
  // When pickup is announced, type it here. Until then, leave "".
  // Example: "Saturday, December 12, 9 AM to noon at 123 Main St, Culpeper."
  pickupDetails: "",

  // Optional phone number or email for questions. Leave "" to hide.
  contact: "",

  // Prices are in cents: 1800 = $18.00. "max" is the most one order can include.
  // Set soldOut: true to stop orders for that option.
  products: [
    {
      id: "16oz", group: "retail", badge: ["16", "oz"],
      title: "16 oz bottle", note: "$18.00 per bottle",
      unit: "bottle", units: "bottles",
      stripeName: "Local Honey, 16 oz bottle", summary: "16 oz bottle",
      priceCents: 1800, max: 12, soldOut: false,
    },
    {
      id: "case", group: "wholesale", badge: ["12", "pack"],
      title: "Case of 12 bottles", note: "16 oz bottles at $12.50 each. Minimum 1 case.",
      unit: "case", units: "cases",
      stripeName: "Local Honey, wholesale case (12 x 16 oz bottles)", summary: "case of 12 (wholesale)",
      priceCents: 15000, max: 10, soldOut: false,
    },
  ],
};

export const DEFAULT_PICKUP = "Pickup location and date will be announced.";

export const money = (cents) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
