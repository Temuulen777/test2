# Coffee Namu: New Year cake pre-orders

This is a Next.js 16 app that runs on Cloudflare Workers (through OpenNext). Orders are stored in Supabase, and payments go through BYL.mn.

## Layout

| Path | What |
|---|---|
| `app/[lang]/…` | Pages in `mn` and `en`: home (hero), `cakes`, `cakes/[slug]`, `cart`, `locations`, `order` (thank-you) |
| `app/api/checkout` | Creates an order from the cart. Prices are computed on the server, and the customer is sent to BYL. |
| `app/api/byl/webhook` | Receives BYL `checkout.completed`. The signature is checked, each event is processed once, and the checkout is re-read from BYL. |
| `app/api/order` | Returns the order status for the thank-you page. |
| `components/` | Site frame (`chrome`), footer, hero, cake cards, product page, cart sheet, checkout |
| `lib/catalog.ts` | Cake type and price helpers, branches and pick-up days. |
| `lib/server/cakes.ts` | Loads the cakes from Supabase (`public.cakes`). Pages render per request and keep the list for 10 s per Worker instance; checkout always reads the database. |
| `app/admin`, `components/admin.tsx`, `app/api/admin/*` | Admin at **admin.nomadd.space**: e-mail sign-in, then edit / add / hide cakes and upload photos (Supabase Storage bucket `cake-photos`). |
| `lib/i18n*.ts` | English text for each Mongolian line |
| `lib/store.ts` | Browser state (cart, branch, pick-up, customer, dark/festive) |
| `lib/server/` | Server-only code: env, Supabase, BYL |
| `supabase/migrations/` | Database tables with row-level security |

## Run locally

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in the keys
npm run dev                      # http://localhost:3000
npm run preview                  # same as production, in Cloudflare's runtime
```

## Go live (one time)

1. **Supabase.** Create a project in the Seoul region. In the SQL editor, run the files in `supabase/migrations/` in order. Copy the project URL and the `service_role` key.
2. **BYL.mn.** Verify the business, create a project and an API token. Add a webhook endpoint at `https://YOUR-DOMAIN/api/byl/webhook` for `checkout.completed`, then copy its signing secret. Test mode only allows payments up to 100₮.
3. **Cloudflare.** Run `npx wrangler login`. Put `SITE_URL`, `BYL_PROJECT_ID` and `SUPABASE_URL` in `wrangler.jsonc` → `vars`. Then add the secrets:
   ```bash
   npx wrangler secret put BYL_TOKEN
   npx wrangler secret put BYL_WEBHOOK_SECRET
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   ```
4. Run `npm run deploy`, then attach the domain under Workers → Settings → Domains.

Until the BYL and Supabase keys are set, the site works and the "Order" button shows "the payment step is coming soon".

## Notes

- Next is pinned to **16.4.5**, the version OpenNext is tested with. 16.5.0 failed in the Workers runtime because of a new manifest file.
- `cacheComponents` is off, because OpenNext on Cloudflare does not fully support it yet. Shop pages render per request (they read the cakes from Supabase).
- **Admin.** `admin.nomadd.space/` is rewritten to `/admin` (`next.config.ts`); `nomadd.space/admin` redirects there. Admins are rows in `public.admins` (lower-case e-mail), added in the SQL editor. Sign-in: the Worker e-mails a 6-digit code and a link from `noreply@nomadd.space` through **Cloudflare Email Service** (`send_email` binding `EMAIL`; Workers Paid can send to any address). Codes are stored hashed in `public.admin_login_codes`: 10 minutes, single use, 5 tries, one send per minute and 8 per hour per address. After that the server sets its own signed cookie (`namu_admin`, 7 days, HMAC keyed from the service role key). Removing the row in `admins` locks the person out at once. Supabase Auth is not used.
- **Limits.** `public.shop_settings` (one row: open/close time, hours before a slot it closes, cakes per slot, minutes an unpaid order holds its place, pickup year), `public.branch_capacity` (per-branch override) and `cakes.stock`, all set in the admin's *Хязгаар* and *Бялуу* tabs. `place_order()` checks and inserts in one transaction under an advisory lock, so two buyers cannot take the last place; paid orders and pending ones younger than the hold count. `availability()` feeds `/api/availability`, which the shop reads every minute to grey out full / closed times and mark sold-out cakes.
- **One-time setup:** Cloudflare Dashboard → Email Service → Email Sending → Onboard Domain → `nomadd.space` (adds SPF/DKIM/DMARC records).
- **Grants.** This Supabase project does not grant table rights to API roles by default; `0003_grants.sql` does it. New tables need their own grants.
- Worker size is about 1.1 MiB gzip. The limit is 3 MiB on Free and 10 MiB on Paid.
