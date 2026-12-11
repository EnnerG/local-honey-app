# Local Honey order app

Shoppers order 16 oz bottles ($18 each, up to 12) and/or wholesale cases (12 bottles at $12.50 each, $150
per case, up to 10). They enter their name, phone, email and mailing address, and choose to pay with the
QR code or at pickup. The order is saved in Netlify and emailed to the seller. No payment is taken on the site.

## Everything you edit is in `public/shop.js`
- `pickupDetails`: type the pickup place and date once announced. Until then the page says "Pickup location and date will be announced."
- `contact`: optional phone or email shown on the page.
- `paymentQr`: when you have a payment QR image, add it to the `public` folder (for example `pay-qr.png`) and type its name here.
  Shoppers who chose "QR code" then see it on their confirmation page. `paymentNote` is the line shown beside it.
- Prices, limits and sold-out switches for each product.

## Setup (Netlify, once)
1. Upload these files to your GitHub repository, replacing the old ones. You can leave the old `netlify` folder or delete it; the page no longer uses it.
   Netlify rebuilds the site by itself.
2. In Netlify, open your project and look for **Forms** in the left menu. After the rebuild, a form named **order** should be listed.
   If it isn't, place a test order first (step 4); it appears after the first submission or once the deploy finishes.
3. Turn on the email: open **Project configuration**, then **Notifications** (menu names change), then **Form submission notifications**,
   then **Add notification**, choose **Email notification**, enter `busmgr788@gmail.com`, and pick the form **order**.
4. Place a test order on your link. Check that it shows under **Forms**, that the email arrives (also check spam), and that the
   subject reads like `Local Honey order HNY-ABC234: 2 x 16 oz bottle, $36.00`.
5. If you added a payment key earlier, delete that old variable (`STRIPE_SECRET_KEY`) from Netlify. It is no longer used.

## Reading orders
Each email lists the order code, items, total, payment choice, name, phone, email, mailing address and any business name.
Check that the total matches the items: bottles $18, cases $150. The order is final once payment is received.
Orders are also stored under **Forms**, with spam in a separate list. The contact details are stored in the Netlify account, so keep that login private.

## Notes
- Spam: Netlify filters it, and the form has a hidden field that catches bots.
- Stock is not counted. Set `soldOut: true` on an option when you run out.
- The mailing address is only for follow-up if a shopper misses pickup. Nothing is shipped.

## For developers
`npm test` runs the order logic tests (Node 20+, no installs).
