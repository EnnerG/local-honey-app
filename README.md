# Local Honey order app

Shoppers order 16 oz bottles ($18 each, up to 12) and/or wholesale cases (12 bottles at $12.50 each, $150
per case, minimum 1, up to 10) and pay on Stripe. Pickup only; location and date to be announced.

## 1. Before launch
- When pickup is announced, type the place and date into `pickupDetails` in `public/shop.js`, then send it to
  shoppers who already ordered (their email and phone are in Stripe). Add your contact in `contact`.
- Virginia honey rules: if you sell under the home exemption (Va. Code 3.2-5130 C.5), the jar label must read
  "PROCESSED AND PREPARED WITHOUT STATE INSPECTION. WARNING: Do Not Feed Honey to Infants Under One Year Old."
  The exemption is limited to under 250 gallons a year and restricts what other foods the resident processes
  and sells. Ask the VDACS Food Safety Program whether you qualify.
- Sales tax: Virginia's rate on food for home consumption is 1%. Decide whether to add it (step 5).
  If set, the tax rate in step 5 applies to cases too; buyers with a resale certificate are generally exempt.

## 2. Stripe (in the seller's name, so money goes to the seller's bank)
1. The seller creates an account at https://stripe.com.
2. In test mode (or a sandbox), copy the secret key. It starts with `sk_test_`.
   Treat it like a password. Never put it in a file or on GitHub.

## 3. Publish (GitHub + Netlify, no command line)
1. On GitHub, create a new private repository. Choose "uploading an existing file" and drag in everything
   inside this folder, including the `netlify` folder. Commit.
2. At https://app.netlify.com/start, import that repository. Netlify reads the settings from `netlify.toml`.
3. In the Netlify project, add an environment variable `STRIPE_SECRET_KEY` with the test key.
4. Redeploy so the key takes effect. Your link looks like `https://your-name.netlify.app`.

Do not use drag-and-drop on Netlify for this; use the GitHub import so the checkout functions are built.

## 4. Test, then go live
1. Order on your link. Card `4242 4242 4242 4242`, any future expiry date, any 3-digit CVC.
2. Check that the thank-you page shows an order code and the payment appears in Stripe.
3. Activate the Stripe account. Replace the variable with the `sk_live_` key and redeploy.
4. Place one real order, then refund it from Stripe.

## 5. Stripe settings
- Turn on customer email receipts for successful payments.
- Turn on email notifications for new payments in the Stripe profile.
- Optional tax: create a 1% tax rate in Stripe (exclusive adds it on top; inclusive keeps $18 and $150 final).
  Add its ID (`txr_...`) as `STRIPE_TAX_RATE_ID` in Netlify, then redeploy.
  Test and live mode each need their own ID.

## Daily use
- Orders: Stripe Dashboard > Payments. Each description reads like `HNY-ABC234 | PICKUP | 2 x 16 oz bottle`.
  Open a payment for the shopper's details and order note.
- Match the order code at pickup.
- Price change or sold out: edit `public/shop.js` on GitHub. Netlify republishes automatically.
- Stock is not counted. Set `soldOut: true` on an option when you run out.

## Costs
- Stripe standard US pricing: 2.9% + 30 cents per domestic card payment, no monthly fee.
  About $0.82 on an $18 order and $4.65 on a $150 case.
- Netlify free plan: allows commercial use; monthly credits are capped (300, with 15 per publish)
  and the site pauses if they run out. Batch your edits.

## For developers
`npm test` runs the checkout tests (Node 20+, no installs).
