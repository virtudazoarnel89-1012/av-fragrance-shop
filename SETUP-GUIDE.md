# AV Fragrance — setup guide (Step 3: Orders + Shop website)

Everything here uses free plans: GitHub, Vercel Hobby, and your current Supabase project.

## A. Database (Supabase SQL Editor)
Open: https://supabase.com/dashboard/project/cvukdejemuishwnntroe/sql/new

1. Open `supabase/stage16_shop_products.sql` from your AV-AR repo. Copy ALL of its contents, paste them into the editor, click inside it, press Ctrl+A (nothing highlighted), then click **Run**. You should see "Success. No rows returned".
2. Click **+ New query**, then do the same with `stage17_shop_orders.sql` (it's in the AV-AR zip).
   Stage 16 must run before stage 17.

## B. Update AV-AR (existing repo `AV-AR-Project`)
1. Unzip `AV-AR-stage17-orders.zip`.
2. In GitHub, open the repo, then **Add file → Upload files**. Drag in the unzipped folders (`app`, `components`, `lib`, `supabase`) so every file lands in the same path it has in the zip.
3. Commit. Vercel redeploys AV-AR by itself in about 2 minutes.
4. In AV-AR, under **My Business**, you'll now see: Orders, Products, Inventory log, Messages, Shop settings.

## C. Shop website (new repo + new Vercel project)
1. On GitHub, click **New repository**, name it `av-fragrance-shop`, and set it to Public. Click Create.
2. Click **uploading an existing file**. Unzip `av-fragrance-shop.zip`, then drag ALL its contents in (the files and the `app`, `components`, `lib` folders, not the outer folder). Commit.
3. On Vercel, go to **Add New → Project**, import `av-fragrance-shop`, and open **Environment Variables**. Add:
   - `NEXT_PUBLIC_SUPABASE_URL`: the same value as in your AV-AR Vercel project
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the same value as in your AV-AR Vercel project (the **anon/public** key only, never the service_role key)
   - `NEXT_PUBLIC_SITE_URL`: e.g. `https://av-fragrance-shop.vercel.app` (update it if you add your own domain later)
   - Optional, only if you have them: `NEXT_PUBLIC_GA_ID` (Google Analytics, `G-...`), `NEXT_PUBLIC_FB_PIXEL_ID` (numbers only)
4. Click **Deploy**.

## D. Open the shop
1. In AV-AR, go to **Shop settings**. Fill in your GCash number and name, your bank details, your contact email and mobile, your shipping fee, and the free-shipping amount. Click Save.
2. In **Products**, add your real fragrances: sizes with price, cost and stock, plus photos, and set each to **Active**. Fill in notes, type and longevity only with facts from your supplier.
3. When everything is ready, tick **Accepting orders** in Shop settings. Until then, visitors can browse, but checkout stays closed.
4. The 4 demo products (AV BLUE, NOIR, INTENSE, ELITE) show a DEMO badge and can't be bought. Delete them or set them to Draft once you have real products.

## How orders work
- The customer pays by GCash or bank transfer, uploads the receipt, and enters the reference number. The order is saved as **Awaiting payment check**.
- **Stock is reserved the moment the order is placed**, so two people can't buy the last bottle. If you **Reject payment** or **Cancel**, the stock goes back automatically. Every movement shows in the Inventory log as "Order #1001…".
- In **Orders**: check your GCash or bank for the amount and reference, then:
  - Confirm payment → **Paid**
  - Mark shipped, with the courier and tracking number → **Shipped**
  - Mark completed → **Completed**
- Prices are always taken from your database, never from the customer's browser.
- Receipts are private. Only admins can see them, through a link that expires after 10 minutes.
- Contact-form messages appear in **Messages**. Reply by email.

## Not included yet (later stages)
Customer reviews, best sellers, newsletter, discount codes, Maya or Cash on Delivery, customer accounts and order tracking, email notifications, and sales reports.

## Email alerts (stage 18)
1. Run `supabase/stage18_shop_alerts.sql` in the Supabase SQL Editor.
2. Sign up free at https://resend.com, using the email that should receive the alerts. Go to API Keys → Create API Key and copy it (starts with `re_`).
3. In AV-AR → Shop settings → Email alerts: put that same email in "Send to" and save. Click Copy next to the alert key.
4. In Vercel → av-fragrance-shop → Settings → Environment Variables, add:
   - `RESEND_API_KEY` = the `re_...` key
   - `SHOP_NOTIFY_SECRET` = the alert key you copied
   Then go to Deployments → ⋯ on the latest → Redeploy.
5. A daily check at 9:00 AM sends any alert that was missed.
