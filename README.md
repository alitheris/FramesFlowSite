# FramesFlow

Website and order system for FramesFlow (framesflow.online), a done-for-you video service for YouTube creators. A customer sends a voiceover, pays with credits, and gets a finished long-form video. A person checks every video before it is delivered. FramesFlow is a project of Alitheris.

The repository holds the whole product:

- The public site: home, work, pricing, credits, how it works, services, niches, legal pages, free sample page, contact.
- The customer app: sign in, order chat with a 3-step order form, delivery countdown, delivery downloads, revisions, refund requests, dashboard.
- Payments: Stripe Checkout when Stripe keys are set, manual confirmation from the admin console when they are not.
- The admin console on a second hostname (admin.framesflow.online): orders, payments, refunds, users, coupons, inbox, email log, bot messages, settings, visitor and sign-in counts.
- Reel Runner, the small game on the order page that earns free credits. The scoring rules run in one shared engine and the server replays every run before it awards anything.

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, libSQL (SQLite file locally, Turso in production), Nodemailer for Zoho SMTP, Stripe, zod. It runs on Cloudflare Workers through the OpenNext adapter.

## Folders

| Path | What is there |
| --- | --- |
| `src/app/(site)` | Public pages. Most are built once at deploy time and served as static files; `/login` and `/refund` render per request because they read the signed-in user. |
| `src/app/(app)` | Signed-in pages: `/order`, `/orders/[id]`, `/dashboard`, `/checkout/[id]`. |
| `src/app/admin` | Admin console. Only reachable on the admin hostname. |
| `src/app/api` | Route handlers: auth, chat, orders, checkout, Stripe webhook, game, visits, cron purge, health. |
| `src/middleware.ts` | Sends the admin hostname to `src/app/admin` and hides `/admin` on the public hostname. It is named `middleware.ts` rather than `proxy.ts` because the Cloudflare adapter supports that file fully. |
| `src/lib` | Database, auth, mail, plans and credit maths, bot replies, game engine, Stripe. |
| `src/content` | Copy that changes often: work samples (`work.ts`), services and niches (`seo.ts`), FAQs, results, legal text (`legal.tsx`). |
| `wrangler.jsonc` | Cloudflare settings: Worker name, the two custom domains, the 15 minute cron trigger, plain variables. |
| `worker.ts` | Worker entry. It wraps the generated Next.js handler and adds the scheduled retention job. |
| `open-next.config.ts` | Adapter settings. |
| `scripts` | Local seed data and two tuning scripts. |

## Run it locally

You need Node 24 (see `.nvmrc`).

```powershell
npm ci
Copy-Item .env.example .env.local
```

Edit `.env.local`:

- `AUTH_SECRET` and `CRON_SECRET`: any random string of 16 characters or more. This prints one: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `NEXT_PUBLIC_SITE_URL=http://localhost:3000` and `NEXT_PUBLIC_ADMIN_URL=http://admin.localhost:3000`
- `DATABASE_URL=file:./data/dev.db`
- `ADMIN_EMAILS=owner@framesflow.test`

Leave SMTP, Stripe, Google and Discord empty. Without SMTP the sign-in code is returned in the sign-in response and printed in the server console, and payments use the manual flow.

```powershell
node scripts/seed-dev.mjs
npm run dev
```

The seed script only writes to a local file database. It creates `buyer@framesflow.test` on the Creator plan with credits, plus the coupons `WELCOME20` (20 percent off a plan) and `SAMPLE1` (a free 1 credit sample). Open http://localhost:3000, choose Sign in, enter that address, and use the code the form shows.

The admin console is at http://admin.localhost:3000. Browsers resolve `*.localhost` to your machine. Sign in with an address from `ADMIN_EMAILS`.

Two scripts print checks for the credit maths and the game difficulty:

```powershell
node scripts/test-plans.mts
node scripts/test-game.mts
```

A local production build:

```powershell
npm run build
```

The Cloudflare build (`npm run build:cf`) needs Linux or macOS. OpenNext's own documentation says Windows is not fully supported, and on this project the build stops on Windows when it tries to create symbolic links. Cloudflare's build servers run Ubuntu, so the build there is not affected.

## Environment variables

Plain settings live in `wrangler.jsonc` under `vars`. Secrets are added in the Cloudflare dashboard (Worker, Settings, Variables and Secrets, type Secret) and never go into the repository. `.env.example` has the full list with comments and is used for local runs.

| Variable | Where in production | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `wrangler.jsonc` | Public address, `https://framesflow.online`. Used in links, the sitemap, emails and the purge job. |
| `NEXT_PUBLIC_ADMIN_URL` | `wrangler.jsonc` | Admin address, `https://admin.framesflow.online`. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `wrangler.jsonc` | Public contact address. Defaults to `reach@framesflow.online`. |
| `NEXT_PUBLIC_KUKULABS_URL` | `wrangler.jsonc` | Partner link. Defaults to `https://kukulabs.online`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `MAIL_FROM` | `wrangler.jsonc` | Zoho Mail settings. `smtp.zoho.com`, `465`. |
| `AUTH_SECRET` | Secret | Signs session cookies. At least 16 random characters. |
| `ADMIN_EMAILS` | Secret | Comma separated list. Only these addresses can sign in to the admin hostname or open the console. An empty list means nobody has admin access. |
| `CRON_SECRET` | Secret | Shared secret for `/api/cron/purge`. |
| `DATABASE_URL` | Secret | A Turso address starting with `libsql://`. |
| `DATABASE_AUTH_TOKEN` | Secret | Turso database token. |
| `SMTP_PASS` | Secret | Zoho app password for the sending address. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Secret | For Google sign-in. Leave out to hide the Google button. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Secret | For card payments. Leave out to use manual payments. |
| `DISCORD_WEBHOOK_URL` | Secret | Order and payment copies. The admin Settings page can store it instead. |
| `ADMIN_HOSTS` | Secret or `vars` | Optional. Extra hostnames that serve the admin console. Any hostname starting with `admin.` works without it. |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | `vars` | Search console verification tokens. |

The server code reads these at request time, so a change to a secret or a variable applies when Cloudflare finishes the new version, with no rebuild.

## Deploy on Cloudflare from GitHub

One Worker serves both hostnames. There is no second project and no second deployment. `wrangler.jsonc` lists `framesflow.online` and `admin.framesflow.online` as two custom domains of the same Worker, and `src/middleware.ts` decides by hostname which site to show.

### 1. Put the domain on Cloudflare

The custom domains only work when `framesflow.online` is an active site in your Cloudflare account. If the domain is registered elsewhere, add it in Cloudflare (Websites, Add a domain), then change the nameservers at the registrar to the two Cloudflare gives you and wait until the status is Active.

Check the DNS records Cloudflare imported before you switch nameservers. Your Zoho Mail records (MX, SPF, DKIM) must be there or email stops. Do not create records named `admin` or an apex record yourself. Cloudflare creates both when the Worker deploys, and it refuses when a conflicting record already exists.

### 2. Database

Create a database in Turso, copy its address (it starts with `libsql://`) and create a database token. They go into the secrets `DATABASE_URL` and `DATABASE_AUTH_TOKEN`. The tables are created on first use, so there is nothing to migrate. On Cloudflare the code uses the web driver of `@libsql/client`, which talks to Turso over HTTPS. A `file:` address does not work there.

### 3. Connect GitHub

1. Push this repository to GitHub.
2. In Cloudflare, open Workers and Pages, Create application, choose to import a repository, and pick it. Name the Worker `framesflow`. The name must match `name` in `wrangler.jsonc`, otherwise the build fails.
3. Build command: `npm run build:cf`
4. Deploy command: `npx opennextjs-cloudflare deploy`
5. Under Build variables add `CF_BUILD` with the value `1`. Cloudflare also sets `WORKERS_CI` during builds, which `next.config.ts` accepts as well, but this variable keeps the build correct either way.
6. Save and deploy. The repository pins Node 24 in `.nvmrc`, which Cloudflare's build image preinstalls.

After the first deploy finishes, add the secrets from the table and save. Cloudflare makes a new version for each change.

### 4. Checks

Open these:

- `https://framesflow.online/api/health` should return `"admin":false` and `"database":"ok"`.
- `https://admin.framesflow.online/api/health` should return `"admin":true` and `"database":"ok"`.
- `https://admin.framesflow.online` should show the admin sign-in page, not the public site.

If the admin hostname shows `"admin":false`, set the secret `ADMIN_HOSTS` to `admin.framesflow.online` and read the health output from both hostnames again.

### 5. Email (Zoho)

Create an app password for `admin@framesflow.online` in Zoho and set the secret `SMTP_PASS`. If the Zoho account is in the EU or India data centre, change `SMTP_HOST` in `wrangler.jsonc` to `smtp.zoho.eu` or `smtp.zoho.in`. Without SMTP settings, production sends no email and nobody can receive a sign-in code, so this step comes before everything that needs a login.

Send yourself a sign-in code from the live site. On a local Worker this code path was tested against a mail server on this machine and against Zoho's server up to the login step. A full send with your real password has not been run, so the first real code is the final check. Replies go to `reach@framesflow.online`.

### 6. Google sign-in

In Google Cloud, create an OAuth client of type Web application and add both redirect addresses:

```
https://framesflow.online/api/auth/google/callback
https://admin.framesflow.online/api/auth/google/callback
```

Put the client ID and secret in the secrets `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The admin hostname still checks `ADMIN_EMAILS`, so a Google account that is not on the list is refused there.

### 7. Stripe

Start with a Stripe sandbox, not live keys.

1. Create a restricted key with write access to Checkout Sessions only (it starts with `rk_`). Put it in the secret `STRIPE_SECRET_KEY`.
2. In Stripe, add a webhook endpoint at `https://framesflow.online/api/stripe/webhook` and select these four events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
3. Copy the signing secret (starts with `whsec_`) into the secret `STRIPE_WEBHOOK_SECRET`.
4. Buy a plan with Stripe's test card `4242 4242 4242 4242`, and check that credits arrive and the purchase shows as paid in the admin Payments page.

Credits are granted by the webhook, and also by the page the customer returns to after paying, whichever arrives first. A replayed event cannot grant twice. To go live, repeat the steps with live keys and a live webhook endpoint.

Stripe tax collection is not turned on. Turn it on only after you have a registration in the places you sell to.

Marking a purchase refunded in the admin console takes back the credits, emails the customer and posts a notice in their chat. It does not send money back. Issue the money refund in the Stripe dashboard.

### 8. Discord

Create a webhook in the Discord channel that should receive new orders, payments and refund requests. Paste it into the secret `DISCORD_WEBHOOK_URL`, or into the admin Settings page, which has a test button.

### 9. The retention job

`wrangler.jsonc` has a cron trigger that runs every 15 minutes (UTC). `worker.ts` handles it by calling `/api/cron/purge` with the secret `CRON_SECRET`. The route deletes a customer's voiceover link, notes, reference files and script link 2 hours after delivery, and the finished video 6 days after delivery.

Cloudflare shows the trigger under the Worker's Settings, Triggers. A change to a cron schedule can take up to 15 minutes to apply. To check the route yourself:

```powershell
curl.exe -X POST -H "x-cron-secret: YOUR_CRON_SECRET" https://framesflow.online/api/cron/purge
```

A correct secret returns `{"ok":true,...}`. A wrong or missing secret returns 401.

### 10. Plan limits

A Worker on the Free plan gets 10 ms of CPU time per request. A server-rendered Next.js page with a database call can pass that, and Cloudflare then answers with error 1102. Static files such as images and scripts cost almost nothing. Start on the Free plan to test. If dynamic pages such as `/order`, `/dashboard` or the admin console fail with 1102, move the account to the Workers Paid plan.

## Before you launch

- The work samples in `src/content/work.ts` are the seven videos from the FramesFlow channel, each labelled with its style. To add one, copy a line and paste the 11 characters after `watch?v=` or `youtu.be/` into `youtubeId`.
- Have a lawyer read the terms, privacy, refund and data retention text in `src/content/legal.tsx`. It is a template.
- Add `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` under `vars`, then submit `https://framesflow.online/sitemap.xml` in both search consoles.
- Place one real order end to end: sign in, pay, send the order form, deliver from the admin console, download, request a revision.
- Place one more order from an account that has never paid and check that the free-sample badge rule behaves as you want.

## Behaviour worth knowing

- Credit rates per finished minute: stock footage 0.75, video clips 1, 2D animation 1.5, 3D animation 2. Credits are held when an order is submitted and settled on delivery.
- Reel Runner pays 1 credit at 5,000 points and 2 at 10,000, with a cap of 3 credits a day per account. The server replays every submitted run from its seed and jump list, so an edited score earns nothing.
- Visitor counts store one row per visitor per day under a hash that changes daily. No IP address or cookie is stored.
- Public pages are built once at deploy time. Editing copy or videos needs a new deploy, which a push to GitHub starts.
- The 404 page and every public page avoid request headers on purpose. If you add a page that reads `headers()` or `cookies()`, only that page becomes dynamic. A root `not-found.tsx` that reads them would make the whole site render on every request.
- The intro film on the home page is `public/video/framesflow-intro.webm` with an mp4 copy for older Safari. It plays once, muted, when it scrolls into view, and the files have no audio track on purpose. If you replace it, strip the audio first (`ffmpeg -i in.webm -c:v copy -an out.webm`) and update the poster beside it.
- The Results page and the home page section read `src/content/results.ts`. Each entry points at an image in `public/results/` and repeats only the figures visible in that screenshot.
- Work that must finish after the response has gone out (Discord posts, the order received email, the purge that runs on page loads) goes through `background()` in `src/lib/background.ts`. On Cloudflare Workers a plain `void somePromise()` is cut off when the response is sent, so the post or email never happens. Use `discordNotify()` for Discord and `background()` for anything else.
- Next.js 16 prints a notice that the `middleware` file name is deprecated in favour of `proxy`. It is harmless. The Cloudflare adapter marks `proxy.ts` support as experimental, so the project keeps the older name.
