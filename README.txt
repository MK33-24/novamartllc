NOVA MART - Electronics & Gadgets website (base: v32 shop engine)

SETUP (NOTUN PROJECT, NOTUN DATABASE):
1. Node.js LTS install korun (nodejs.org).
2. Supabase e notun project banan (supabase.com > New project). Database password save korun.
   Storage > New bucket: naam "uploads", "Public bucket" on korun.
3. Ei folder e ".env.example" ke copy kore ".env" naam din. Value gulo bosan:
   - DATABASE_URL, DIRECT_URL (Supabase > Connect / Database settings)
   - SUPABASE_URL, SUPABASE_SERVICE_KEY (Project Settings > API)
   - ADMIN_PASSWORD (apnar nijer admin password)
   - ADMIN_SECRET, CUSTOMER_SECRET (dui-ta 32+ akkhor random text)
4. Terminal e folder er vitore giye: npm install
5. npm run dev   -> notun database e sob table toiri hobe + 10 ta sample electronics product dhukbe.
6. Browser e kholun:
   Shop:  http://localhost:3000
   Admin: http://localhost:3000/admin  (password = ADMIN_PASSWORD)

PORER BAR SHUDHU: npm run dev

KI KI BODLANO HOYECHE:
- Naam, phone, email, address: lib/config.js (Nova Mart, Albuquerque NM)
- Logo + favicon: public/brand/logo.png, favicon.png
- Rong: Navy (primary) + Orange (accent) - tailwind.config.js
- Currency: $ (Tk/৳ shob soriye dewa hoyeche)
- Delivery: flat $10 (lib/delivery.js). Free delivery product e tick dile 0.
- Checkout: State dropdown (US states), City field
- Payment: Cash on Delivery only. bKash/Nagad soriye dewa hoyeche.
- Category: Phones, Laptops, Audio, Wearables, Cameras, Gaming, Accessories
- Variant: Storage (64GB/128GB/256GB/512GB/1TB)
- Social links (Facebook/TikTok/WhatsApp page) khali. Admin > Settings theke dite parben.

EKHONO KAJ BAKI (next step):
- Card payment (Stripe) - ekhono nei. Customer online card e pay korte parbe na.
- Product image: Admin > Products e upload korun.
- Sales tax, shipping rate, return policy: business er niyom onujayi thik korun.

=== ONLINE PAYMENT (Stripe + PayPal) ===
Checkout e 3 ta option: Cash on Delivery, Card (Stripe), PayPal.
Order age Pending hoy, payment shafol hole server provider er API diye verify kore Paid (amount Received) hoy.
Customer payment na korle order Pending thake, My Orders theke "Pay now" diye abar pay korte parbe.

.env / Vercel Environment Variables e add korun:
  SITE_URL=https://tomar-domain.com          (production e public URL, jemon https://novamart.com)
  STRIPE_SECRET_KEY=sk_test_... (Live e sk_live_...)
  STRIPE_WEBHOOK_SECRET=whsec_...
  PAYPAL_CLIENT_ID=...
  PAYPAL_CLIENT_SECRET=...
  PAYPAL_ENV=sandbox      (live e "live" dibe)

STRIPE SETUP:
  1. dashboard.stripe.com > Developers > API keys: Secret key copy kore STRIPE_SECRET_KEY.
  2. Developers > Webhooks > Add endpoint: https://tomar-domain.com/api/payments/stripe/webhook
     Event: checkout.session.completed. Signing secret ta STRIPE_WEBHOOK_SECRET e boshan.
PAYPAL SETUP:
  1. developer.paypal.com > Apps & Credentials > Create app. Client ID ar Secret copy korun.
  2. Testing e PAYPAL_ENV=sandbox ar sandbox keys; live e PAYPAL_ENV=live ar live keys.

Test korar somoy: Stripe test card 4242 4242 4242 4242, jekono future date, jekono CVC.
Local test e SITE_URL=http://localhost:3000 dien. Stripe webhook local e stripe CLI diye test kora jay.
