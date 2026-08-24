# WHAT I MUST DO AFTER YOU FINISH

**Read this like a manual, top to bottom, the first time you pick the project back up.**
After that, use it as a reference — every item tells you what to do, why, when, and
whether it's required.

Each item is tagged:
- **[MANDATORY]** — the app will not work correctly (or at all) without this.
- **[OPTIONAL]** — a real feature, but the app works fine without it (a fallback is used).
- **[PRODUCTION ONLY]** — you can completely ignore this for local testing/demos; only do it before real customers use the app.
- **[SKIP FOR DEMO]** — explicitly safe to skip if you just want to show the app to someone quickly.

> This file is updated by me every time I add or change backend functionality.
> If you ever see a feature in the code you don't recognize from here, ask — it
> means this file is out of date and needs a refresh.

---

## PART 1 — One-time setup (do this before running the project for the first time)

### 1. Install Node.js **[MANDATORY]**
- **What:** Install Node.js version 20 or newer on your machine (or wherever you'll run/build the project).
- **Why:** Next.js 15 requires it; nothing runs without it.
- **When:** Before anything else.
- **Skip for demo?** No.

### 2. Run `npm install` **[MANDATORY]**
- **What:** From the project root, run `npm install`.
- **Why:** Installs Next.js, React, Mongoose, JWT, Zod, bcrypt, Stripe, Cloudinary, GSAP, etc. — everything in `package.json`.
- **When:** Immediately after unzipping/cloning the project, and again any time `package.json` changes.
- **Skip for demo?** No — nothing runs without this.

### 3. Set up MongoDB **[MANDATORY]**
- **What:** You need a MongoDB database and a connection string (`MONGODB_URI`). Two options:
  - **Easiest — MongoDB Atlas (free tier):** Go to mongodb.com/atlas, create a free cluster, create a database user (username + password), and under "Network Access" add your IP (or `0.0.0.0/0` for "allow from anywhere" while testing — tighten this later, see Part 5). Copy the connection string from the "Connect" button — it looks like `mongodb+srv://user:password@cluster.mongodb.net/moon-coffee`.
  - **Local MongoDB:** Install MongoDB Community Server on your machine and use `mongodb://localhost:27017/moon-coffee`.
- **Why:** Every single feature (users, products, orders, club, chat) is stored in MongoDB. Nothing works without a working connection string.
- **When:** Before your first `npm run dev`.
- **Skip for demo?** No, but the free Atlas tier is genuinely fine for a demo — it costs nothing and takes ~5 minutes to set up.

### 4. Create your `.env.local` file **[MANDATORY]**
- **What:** Copy `.env.example` to a new file named `.env.local` in the project root, then fill in the values. Full explanation of every variable is in Part 2 below.
- **Why:** Next.js automatically loads `.env.local` and ignores it in git (it's already in `.gitignore`) — this is where all your secrets and configuration live, separate from the code.
- **When:** Before your first `npm run dev`.
- **Skip for demo?** No — at minimum you need `MONGODB_URI` and the two JWT secrets (see below).

### 5. Generate JWT secrets **[MANDATORY]**
- **What:** `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` each need a long, random, unique string (at least 32 characters). Generate two different ones, for example by running this twice in your terminal:
  ```
  openssl rand -base64 48
  ```
  (No `openssl`? Any password generator that gives you 40+ random characters works. Just don't reuse the same string for both, and don't use anything guessable.)
- **Why:** These secrets are what makes your login tokens (JWT) impossible to forge. If someone got these values, they could impersonate any user, including admins.
- **When:** Once, before first run. You can rotate them later (see Part 5, Security).
- **Skip for demo?** No — but a random string you generate in 10 seconds is fine for a demo; it doesn't need to be "production-grade" until real users are on it.

### 6. Run the app locally **[MANDATORY]**
- **What:** `npm run dev`, then open `http://localhost:3000`.
- **Why:** Confirms everything above is wired correctly before you go further.
- **When:** After steps 1–5.
- **Skip for demo?** No — this is the demo, unless you're deploying straight to Vercel (see Part 6).

---

## PART 2 — Environment variables reference

Every variable the backend reads, from `.env.example`, explained:

| Variable | Mandatory? | What it's for | Demo vs Production |
|---|---|---|---|
| `NODE_ENV` | Mandatory | `development` locally, `production` when deployed. Controls secure cookies, logging verbosity, etc. | Set automatically by Vercel in production; leave as `development` locally. |
| `APP_URL` | Mandatory | Your site's public URL. Used to build absolute URLs (e.g. uploaded image links). | `http://localhost:3000` locally; your real domain in production. |
| `MONGODB_URI` | **Mandatory** | Your database connection string. | Same DB can be used for demo and early production, but see Part 5 about splitting them once real customer data exists. |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | **Mandatory** | Signs/verifies login tokens. | Generate once; **must** be different, high-entropy values in production (see Part 5). |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | Optional (has defaults: `15m` / `30d`) | How long login sessions last before needing a refresh / full re-login. | Defaults are sensible for both demo and production. |
| `CHAT_EXPIRY_MINUTES` | Optional (default `15`) | How long a Club's private chat stays open after acceptance. | Same for both; also editable live from Admin → Settings once the panel exists. |
| `CRON_SECRET` | **[PRODUCTION ONLY]**, optional locally | A password that protects the `/api/cron/cleanup-chats` endpoint from being called by random people on the internet. | **Skip for demo** — if unset, the endpoint stays open, which is fine for local testing. **Must set before production** (see Part 4, Cron Jobs). |
| `UPLOAD_PROVIDER` | Optional (default `local`) | `local` saves images to `public/uploads` on the server's own disk — works instantly, zero setup. `cloudinary` uses a real cloud image host. | **Skip Cloudinary for demo** — local storage works fine for testing. **Switch to Cloudinary before production** (see Part 3) because most hosting platforms (including Vercel) wipe local files on every deploy. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Optional, required only if `UPLOAD_PROVIDER=cloudinary` | Credentials for Cloudinary image hosting. | See Part 3. |
| `PAYMENT_PROVIDER` | Optional (default `cod`) | `cod` = Cash on Delivery, works with zero setup. `stripe` = real card payments. | **Skip Stripe for demo** — COD works out of the box. **Set up Stripe before accepting real payments** (see Part 3). |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Optional, required only if `PAYMENT_PROVIDER=stripe` | Credentials for Stripe. | See Part 3. |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | Optional (has defaults) | How many requests per window before someone is rate-limited (e.g. brute-force login protection). | Defaults are reasonable for both demo and production. |

---

## PART 3 — Optional integrations (skip for demo, needed before real launch)

### 7. Cloudinary (image uploads) **[OPTIONAL — PRODUCTION RECOMMENDED]**
- **What:** Sign up free at cloudinary.com, get your Cloud Name, API Key, and API Secret from the dashboard, and put them in `.env.local` (or your hosting provider's environment variables). Set `UPLOAD_PROVIDER=cloudinary`.
- **Why:** The default (`local`) upload provider saves files to the server's own disk. That's perfect for local testing, but **Vercel (and most serverless hosts) wipe local files on every deploy** — any product/club/avatar images uploaded that way will vanish the next time you deploy. Cloudinary stores them permanently and serves them fast via a CDN.
- **When:** Before your first real production deploy where users will actually upload images that need to persist (product photos, avatars, club chat images).
- **Skip for demo?** Yes, completely safe to skip — local storage works fine for a demo or for local development.

### 8. Stripe (real card payments) **[OPTIONAL — PRODUCTION ONLY IF YOU WANT CARD PAYMENTS]**
- **What:** Sign up at stripe.com, get your Secret Key from the dashboard, put it in `STRIPE_SECRET_KEY`, set `PAYMENT_PROVIDER=stripe`. Then set up a webhook (Stripe Dashboard → Developers → Webhooks → Add endpoint, pointing at `https://yourdomain.com/api/payments/webhook/stripe`), and put the webhook's signing secret in `STRIPE_WEBHOOK_SECRET`.
- **Why:** Without this, all orders are Cash-on-Delivery — completely functional, just not card payments. Stripe is what lets customers actually pay by card at checkout.
- **When:** Before you want to accept real card payments. Not needed at all if COD is your actual business model.
- **Skip for demo?** Yes — COD works with zero configuration and is a genuinely complete payment flow for demo purposes.

---

## PART 4 — Cron jobs (scheduled cleanup)

### 9. Understand what the cron job does **[MANDATORY CONCEPT, SETUP IS PRODUCTION-ONLY]**
- **What it does:** Two things run on a schedule: (1) Club private chats that have passed their time limit get closed/deleted, and (2) Clubs whose "join window" has expired get auto-closed. This happens two ways at once: MongoDB itself automatically deletes expired chat data in the background (no setup needed, always on) — and there's also a `/api/cron/cleanup-chats` endpoint you can call on a schedule as a backup, for instant/predictable cleanup instead of waiting on MongoDB's background timer.
- **Why you need to actually schedule it:** MongoDB's automatic cleanup alone is enough for correctness (expired chats become invisible/inaccessible immediately regardless), but calling the endpoint on a schedule keeps the database tidier and removes expired data faster and more predictably.
- **Skip for demo?** Yes, completely — nothing breaks if you never call this endpoint. Data just gets cleaned up a bit later by MongoDB's own background process instead of on-demand.

### 10. Set the `CRON_SECRET` **[PRODUCTION ONLY]**
- **What:** Add a random secret string as `CRON_SECRET` in your production environment variables.
- **Why:** Without it, `/api/cron/cleanup-chats` is callable by anyone on the internet. It's not dangerous (it only deletes already-expired data), but it's still good practice to lock it down.
- **When:** Before production launch.

### 11. Schedule the cron job **[PRODUCTION ONLY]**
- **What:** If you deploy to Vercel, this is **already configured for you** in `vercel.json` — it calls the endpoint every 5 minutes automatically, no extra setup. If you deploy elsewhere, set up any scheduler (a system crontab, GitHub Actions on a schedule, cron-job.org, etc.) to send a request every few minutes to:
  ```
  https://yourdomain.com/api/cron/cleanup-chats?secret=YOUR_CRON_SECRET
  ```
- **When:** Before production launch.
- **Skip for demo?** Yes.

---

## PART 5 — Creating your first Admin account **[MANDATORY before you can use the Admin Panel]**

- **What:** Every account that registers through the normal sign-up form gets the `user` role, never `admin`, on purpose (so nobody can make themselves an admin through the API). To get your **first** admin account, you currently need to flip one field directly in the database:
  1. Register a normal account through the app (or via `POST /api/auth/register`) with the email you want to use as your admin login.
  2. Open MongoDB Atlas (or MongoDB Compass if using it locally) → your database → the `users` collection.
  3. Find your user document (search by email) and change its `role` field from `"user"` to `"admin"`.
  4. Log out and log back in on the site (or just refresh — but logging out/in guarantees your session token reflects the new role).
- **Why:** This is a deliberate security decision, not an oversight — there's no API endpoint that lets anyone (even an existing admin) promote a brand-new signup straight to admin without a manual step, which prevents a whole category of privilege-escalation bugs.
- **When:** Immediately after your first deploy/setup, before you try to access `/admin` (or any `/api/admin/*` route).
- **Skip for demo?** No — you cannot see the Admin Panel at all without at least one admin account existing.
- **Note:** Once you have one admin, that admin can promote other users to admin from inside the Admin Panel itself (Users → Edit → Role) — this manual database step is genuinely only needed once, for the very first admin.

---

## PART 6 — Using the Admin Panel (a first-time walkthrough)

This part didn't exist until you asked — everything above only covered *setting up*
an admin account, not *using* the panel itself. Here's that missing piece.

### 12. How to get in **[MANDATORY]**
- **What:** Once you have an admin account (Part 5), log in normally on the site,
  then go to `/admin` (e.g. `http://localhost:3000/admin` locally, or
  `https://yourdomain.com/admin` in production). There's no separate admin login
  page — it's the same login, just gated by your account's role.
- **Why:** Anyone whose account isn't `role: "admin"` gets silently redirected
  back to the storefront if they try to visit `/admin` — this is intentional
  (see `hooks/useAdminGuard.js`), not a bug.
- **When:** Any time you want to manage the shop.

### 13. What's on the left (or, on mobile, behind the ☰ menu icon)
The sidebar is grouped exactly like this:
- **Overview** → Dashboard (your home screen — revenue, orders, users, and all 10 charts at a glance)
- **Commerce** → Orders, Products, Categories, Inventory, Coupons, Discounts
- **People** → Customers, Club, Reviews
- **Insights** → Analytics, Payments
- **System** → Notifications, Security, Settings

### 14. A sensible first-time order of operations **[RECOMMENDED]**
If this is a brand new store with an empty database, do things in roughly this order —
each step unlocks the next one:
1. **Settings** — set your store name, currency, tax rate, and delivery fee first.
2. **Categories** — create at least one category (e.g. "Coffee") before adding products; a product can't be created without picking a category.
3. **Products** — add your menu items, with images, price, and starting stock.
4. **Coupons / Discounts** — optional, add these whenever you're ready to run a promotion.
5. From here on, **Orders**, **Customers**, **Inventory**, and everything else populate themselves automatically as real customers use the storefront — there's nothing left to "set up," you're just observing and managing real activity.

### 15. What each page is *for*, in one line each
- **Dashboard** — the only page you need to check daily; everything else is for when you need to *act* on something.
- **Orders** — confirm/prepare/mark-delivered/cancel/refund. This is where you run day-to-day fulfillment.
- **Products / Categories** — your menu. Edit anytime; changes go live immediately.
- **Inventory** — record a restock when new stock arrives, or log damaged/wasted stock. Don't edit a product's stock number directly for these — use Inventory's Restock/Damaged/Wasted buttons instead, so the ledger (and your inventory value) stays accurate. Editing stock directly from the Products page is really only for correcting a one-off mistake.
- **Coupons / Discounts** — Coupons are codes customers type in; Discounts are automatic (no code needed) and apply the moment they're active.
- **Customers** — search anyone, open their profile to see everything about them, and suspend/ban only if truly needed — both immediately log the person out everywhere.
- **Club** — oversight only; you're not expected to do anything here day-to-day unless there's a problem to moderate.
- **Analytics** — for weekly/monthly business decisions (who your best customers are, what's selling), not daily use.
- **Reviews** — approve genuine reviews so they show up publicly; reject spam; delete anything that shouldn't have been posted at all.
- **Payments** — a read-only ledger of every payment attempt, for reconciliation.
- **Notifications** — your own alert inbox (new orders, low stock, failed payments). Check this if you're away from the Dashboard for a while.
- **Settings** — the few things that are safe to change yourself, plus a read-only panel showing what's configured via environment variables (Cloudinary, Stripe, etc. — see Part 3 to actually change those).
- **Security** — an audit trail. You shouldn't need this unless something looks wrong and you need to know who did what, when.

### 16. Known rough edges — small, and safe to ignore for now **[OPTIONAL to ever fix]**
Flagging these honestly rather than pretending they don't exist:
- There's no button yet for an admin to remove one specific member from *someone else's* Club — only that Club's own owner can do that today. An admin can still force-close the entire Club if needed.
- The "low stock" threshold (5 units) is currently fixed in the code, not an editable Setting.
- Notifications (new orders, low stock, etc.) can't be individually turned off — they're all on.

None of these block real usage; they're just not as configurable as they could be yet.

## PART 7 — Deploying to Vercel

### 17. Push the project to a Git repository **[MANDATORY for Vercel deploy]**
- **What:** Push the project to GitHub, GitLab, or Bitbucket.
- **Why:** Vercel deploys directly from a connected Git repository.
- **When:** Before connecting to Vercel.

### 18. Import the project into Vercel **[MANDATORY for Vercel deploy]**
- **What:** vercel.com → New Project → import your repository. Vercel auto-detects Next.js — no configuration needed for the build itself.
- **When:** Whenever you're ready to deploy.

### 19. Add all environment variables to Vercel **[MANDATORY]**
- **What:** In your Vercel project → Settings → Environment Variables, add every variable from your `.env.local` (see Part 2's table) — `MONGODB_URI`, both JWT secrets, `CRON_SECRET`, and any Cloudinary/Stripe variables you're using.
- **Why:** `.env.local` never gets uploaded (it's git-ignored on purpose, since it holds secrets) — Vercel has zero knowledge of your environment variables until you add them there directly.
- **When:** Before your first deploy — the app will fail to start in production without at least `MONGODB_URI` and the JWT secrets.
- **Important:** Set `NODE_ENV` is handled automatically by Vercel (don't override it) — but do double check `APP_URL` is set to your real production URL, not `localhost`.

### 20. Verify the Vercel Cron is active **[PRODUCTION ONLY]**
- **What:** After deploying, check Vercel → your project → Cron Jobs tab — you should see the `/api/cron/cleanup-chats` job listed (from `vercel.json`), running every 5 minutes.
- **Why:** Confirms the scheduled cleanup (Part 4) is actually running in production.
- **Skip for demo?** Yes.

---

## PART 8 — Domain & HTTPS

### 21. Connect your custom domain **[OPTIONAL]**
- **What:** Vercel → your project → Settings → Domains → add your domain, then update your domain registrar's DNS records as Vercel instructs (usually just adding a CNAME or A record).
- **Why:** So the site is reachable at `yourcoffeeshop.com` instead of `yourproject.vercel.app`.
- **When:** Whenever you're ready to go live under your own brand.
- **Skip for demo?** Yes — the free `*.vercel.app` URL works perfectly for demos and even soft-launches.

### 22. HTTPS **[AUTOMATIC — nothing to do]**
- **What:** Vercel automatically provisions and renews an SSL certificate (HTTPS) for both the `.vercel.app` URL and any custom domain you connect.
- **Why it matters:** Login cookies are marked `secure` in production (see `lib/cookies.js`), meaning **they only work over HTTPS**. This is automatic on Vercel, so you don't need to do anything — just don't try to run a production build behind plain HTTP somewhere else without your own SSL setup.

---

## PART 9 — Security hardening before real launch **[PRODUCTION ONLY — safe to skip for demo]**

### 23. Rotate your JWT secrets for production
- **What:** Don't reuse the same "quick and dirty" secrets you generated for local testing (Part 1, step 5) in your real production environment — generate a fresh, separate pair specifically for Vercel's environment variables.
- **Why:** If your local `.env.local` was ever shared, committed accidentally, or exposed, a leaked secret used in production is a real security hole.

### 24. Tighten MongoDB Atlas network access
- **What:** In Atlas → Network Access, replace the "allow from anywhere" (`0.0.0.0/0`) rule you may have used for early testing with Vercel's specific outbound IP ranges, or use MongoDB Atlas's "Vercel integration" (available in Atlas's integrations marketplace) which handles this automatically.
- **Why:** `0.0.0.0/0` means literally any computer on the internet can attempt to connect to your database (they'd still need your username/password, but it's an unnecessary open door).

### 25. Review rate limits
- **What:** The defaults (`RATE_LIMIT_MAX=100` per minute per IP, stricter limits on login/register/checkout specifically) are reasonable, but revisit them once you know your real traffic patterns.
- **Why:** Too loose = vulnerable to abuse; too strict = legitimate customers get blocked.
- **Note:** The current rate limiter is in-memory (per server instance) — this is correctly documented as a limitation in the code (`lib/rateLimiter.js`). If you ever scale to multiple server instances, this needs to move to a shared store (Redis/Upstash) — not needed for a single-instance/Vercel-serverless deployment doing light-to-moderate traffic.

### 26. Set up admin account hygiene
- **What:** Use a strong, unique password for every admin account. Consider limiting how many admin accounts exist.
- **Why:** Admin accounts can see and manage everything — customer data, orders, payments, other users.

---

## PART 10 — Database backups & maintenance **[PRODUCTION ONLY]**

### 27. Enable automated backups
- **What:** If using MongoDB Atlas, even the free tier's paid upgrade tiers (M2+) offer automated continuous backups you can restore to any point in time — turn this on under Atlas → Backup. If you're stuck on the free M0 tier (which has no built-in backup), schedule your own periodic exports (see next item).
- **Why:** Orders, users, clubs — all real business data. Losing it with no backup is catastrophic and avoidable.
- **When:** Before you have real customer data you can't afford to lose.

### 28. Manual backup option (if not on Atlas's paid backup tier)
- **What:** Run `mongodump --uri="your_connection_string" --out=./backup-folder` periodically (e.g. a weekly cron job on any server, or manually), and store the resulting folder somewhere safe (cloud storage, external drive).
- **Why:** A free-tier safety net if you haven't upgraded Atlas.

### 29. Restoring a backup
- **What:** `mongorestore --uri="your_connection_string" ./backup-folder` (or, on Atlas, use the point-in-time restore UI if you're on a paid tier's automated backups).
- **When:** Only if something goes wrong — data corruption, an accidental bad migration, etc. Test the restore process once in a non-production environment so you're not learning it for the first time during an actual emergency.

### 30. Index maintenance — mostly automatic
- **What:** Every model already defines its indexes in code (`models/*.js`) — Mongoose creates them automatically the first time the app connects to a fresh database. You don't need to manually create indexes.
- **What to actually check periodically:** In MongoDB Atlas → your cluster → "Indexes" tab (or "Performance Advisor"), watch for slow-query suggestions as your data grows — this tells you if you need a new index somewhere the code doesn't already have one.
- **Skip for demo?** Yes entirely — this only matters at real scale.

---

## PART 11 — Keeping the project healthy over time

### 31. Updating npm packages **[ONGOING, PRODUCTION-IMPORTANT]**
- **What:** Periodically run `npm outdated` to see what's behind, and `npm audit` to check for known security vulnerabilities in dependencies. Update with `npm update`, or bump specific packages in `package.json` and re-run `npm install` for bigger version jumps (test locally after any major-version bump before deploying).
- **Why:** Security patches (especially for `jsonwebtoken`, `bcryptjs`, `mongoose`, `next` itself) matter — these are the packages handling your auth and database.
- **When:** Monthly is a reasonable cadence for a small project; immediately if `npm audit` flags something marked "critical" or "high".
- **Skip for demo?** Yes, entirely optional until you have real users.

### 32. Monitoring uptime **[PRODUCTION ONLY]**
- **What:** Use a free service like UptimeRobot, Better Uptime, or Vercel's own built-in Analytics/monitoring to get alerted if the site goes down.
- **Why:** You want to know your site is down before a customer tells you.
- **Skip for demo?** Yes.

### 33. Error logging / monitoring **[PRODUCTION RECOMMENDED]**
- **What:** Right now, errors are logged via `lib/logger.js` to the console — on Vercel, this means they show up in Vercel's own function logs (Vercel dashboard → your project → Logs), which is enough to start with. For a more serious setup later, you could wire in a dedicated error-tracking service (e.g. Sentry) — this would mean adding the Sentry SDK and, in `lib/errorHandler.js`'s catch-all block, also reporting unexpected errors to Sentry alongside the existing console log. Not built yet — flagging it here as a natural next step, not something already done.
- **Why:** Console logs on Vercel are only kept for a limited time and aren't great for being alerted immediately when something breaks in production.
- **Skip for demo?** Yes — Vercel's built-in logs are suffient to debug a demo or early-stage launch.

### 34. Regularly review the Admin Panel's Audit Log **[PRODUCTION RECOMMENDED, once the Admin Panel is finished]**
- **What:** Every admin action (order status changes, user suspensions/bans, product/coupon changes, etc.) is being recorded to an audit log as the Admin Panel is built out. Check it periodically once it's live.
- **Why:** Lets you spot mistakes or misuse quickly (e.g. "who cancelled this order?").
- **Skip for demo?** Yes.

---

## PART 12 — Demo mode vs. Production mode — quick reference

| Thing | Demo mode (safe to skip/use defaults) | Production mode (must do) |
|---|---|---|
| MongoDB | Free Atlas tier or local Mongo | Same, but tighten network access (Part 8) + enable backups (Part 9) |
| JWT secrets | Any random string you generate once | Fresh, separate, high-entropy secrets (Part 8) |
| Image uploads | `UPLOAD_PROVIDER=local` (default) | Switch to `UPLOAD_PROVIDER=cloudinary` (Part 3) — local files don't survive redeploys on Vercel |
| Payments | `PAYMENT_PROVIDER=cod` (default) | Switch to `PAYMENT_PROVIDER=stripe` if you want real card payments (Part 3) |
| Cron cleanup | Not needed — MongoDB TTL handles it eventually anyway | Set `CRON_SECRET` + confirm Vercel Cron is active (Part 4) |
| Domain | Default `*.vercel.app` URL is fine | Connect a custom domain (Part 7) |
| Admin account | One manual DB edit, same process either way | Same, plus enforce strong admin passwords (Part 8) |
| Backups | Not needed | Set up automated or manual backups (Part 9) |
| Monitoring/error tracking | Not needed | Set up uptime + error monitoring (Part 10) |

---

## PART 13 — Backend feature changelog

*(This section is appended to every time backend functionality is added or changed, so you always know what's new since you last read this file.)*

### Initial backend (Clean Architecture: auth, storefront, orders, payments, uploads, club/chat, admin CRUD)
- Full JWT auth (register/login/refresh/logout/logout-all/profile/addresses/change-password) with rotating, hashed refresh tokens and reuse detection.
- Role-based authorization (`user`/`admin`).
- Products, Categories, Favorites, Cart, Checkout, Order history/cancel, Notifications.
- Club feature: order-gated creation, join requests, accept/reject, private time-limited chat (TTL-backed auto-expiry + a cron fallback), typing indicator, read receipts, image messages, invite-by-email, remove member, owner-close, member-leave.
- Payments: provider abstraction (`cod` working out of the box, `stripe` real integration + webhook).
- Uploads: provider abstraction (`local` working out of the box, `cloudinary` real integration).
- Admin CRUD: Products, Categories, Coupons, Discounts, Orders (status + mark-paid), Users (role/active), Club oversight, Settings, Dashboard stats.
- Discounts (product/category-scoped, time-windowed) and Coupons (percentage/fixed, usage limits, min order amount) fully wired into cart/checkout pricing.

### This session (in progress): Admin Panel expansion
- **Added `InventoryTransaction` model + repository** — a real stock ledger (restock / sale / damaged / wasted / adjustment), each entry recording quantity, who performed it, and the resulting stock level. This is genuinely new tracking — previously `Product.stock` was just a single number with no history.
- **Added `Review` model + repository** — product reviews with a moderation workflow (pending/approved/rejected) and admin replies. Did not exist before at all.
- **Added `AuditLog` model + repository** — every admin action will be recorded here (who did what, to what, when). Did not exist before.
- **Added `LoginHistory` model + repository** — distinct login events (separate from routine token refreshes) with IP/device info and success/failure reason, auto-expiring after 180 days. Did not exist before.
- **Extended the `User` model** with `accountStatus` (`active`/`suspended`/`banned`), `suspendedUntil`, `statusReason`, and soft-delete fields (`isDeleted`, `deletedAt`) — powers the Admin Panel's Suspend/Ban/Delete customer actions. Previously only a blunt `isActive` boolean existed.
- **Updated the auth gate** (`requireAuth`/`optionalAuth`) and the login flow to enforce these new statuses and to record every login attempt (success or failure) to `LoginHistory`.

*(More entries will be added below as the Admin Panel build continues — new inventory/review/audit-log/analytics API routes, and eventually the full Admin Panel UI itself.)*

### This session (continued): Inventory ledger, reviews, analytics, customer moderation
- **Inventory is now a real ledger, not just a number.** `InventoryTransaction` records every restock, sale, damaged/wasted write-off, and manual adjustment, each with who did it and the resulting stock level. **Important:** checkout and order-cancellation no longer silently change `Product.stock` — they now go through `inventoryService.recordSale()` / `reverseSale()`, so every stock change from a real order has a paper trail. Manual restock/damaged/wasted entries are recorded the same way once the Admin Panel's Inventory page (still to come) calls the corresponding routes.
- **Reviews.** Customers can review a product only if they've actually purchased it (verified-purchase gate). Reviews start `pending` and only affect the product's public rating average once an admin approves them.
- **Full customer profile for the Admin Panel** (`userService.getProfile`): order history, lifetime paid spend, favorite products, club ownership/membership stats (including accepted/rejected/pending join-request counts), and recent login history — all computed from real existing data, nothing fabricated.
- **Customer moderation:** Suspend (with an optional "until" date and reason), Ban (permanent, with reason), Reactivate, and Delete (soft-delete — the account is anonymized and blocked from logging in, but order/payment history is preserved rather than orphaned). All of these immediately revoke every active session for that user.
- **Login history** is now recorded for every login attempt (success or failure, with a reason for failures like `invalid_password`, `banned`, `suspended`) — separate from routine token refreshes, auto-expiring after 180 days.
- **Admin-wide notifications:** the existing Notification system now also broadcasts to every admin account for: new orders, a product crossing into low-stock/out-of-stock as a direct result of a sale, and failed payments. Reuses the exact same Notification model/routes — no parallel system was built.
- **Analytics aggregations added** (all real MongoDB aggregation pipelines, no fabricated numbers): top customers by spend, most active customers, repeat-customer rate, average customer lifetime value, best-selling products/categories, peak order hours, best-selling day of week, average order value (all-time and last-30-days), revenue by day/month, order-status breakdown, and user signup growth by day.
- **Club admin oversight extended:** admins can now list every active/expiring chat room across all Clubs, view a room's messages, and force-delete a room — on top of the existing force-close-a-Club action.
- **Audit logging infrastructure added** (`AuditLog` model + `lib/auditLog.js` helper) — every admin mutation route will call this as routes are wired up next, recording who did what, to what, and when, with IP/device info.

**What this means for you, concretely, once the Admin Panel UI ships:** nothing new to configure — all of this runs on your existing `MONGODB_URI` and doesn't need any new environment variables. The only thing worth knowing: your very first admin account (Part 5 above) is what you'll use to actually see any of this — customer moderation, inventory, reviews, and analytics are all admin-only.

### This session (continued): Admin Panel frontend — foundation + Dashboard
- **New dependency: `recharts`** (added to `package.json`) — powers every chart in the Admin Panel. Run `npm install` again after pulling this update so it actually gets installed.
- **`dashboardService.getStats()` was substantially rewritten** to cover every stat the Admin Panel needs: total/today/week/month revenue, full order-status breakdown, online-users count, returning-customers count, new-users-today, and coupon/discount counts — all real aggregations, nothing new to configure.
- **Admin Panel shell built**: `/admin/*` routes now have their own layout with a desktop sidebar / mobile slide-in drawer, guarded so only accounts with `role: "admin"` can see it (everyone else is silently redirected to the storefront — this reuses your existing role system, no new permission model was introduced).
- **Dashboard page is live** at `/admin` — all ~21 requested stat tiles (with an animated count-up) and all 10 requested chart types (revenue, orders-by-status, user growth, club activity, product popularity, best-selling products/categories, sales by day-of-week, sales by month, peak order hours), all reading real data through the analytics endpoints built earlier this session.
- **Reusable component library added** for every subsequent Admin Panel page: `DataTable` (responsive — real table on desktop, card list on mobile), `Pagination`, `SearchFilterBar`, `StatCard`, chart components, `Drawer` (slide-in forms), `ConfirmDialog`, form field primitives, and a generic `useAdminList` hook so building each remaining CRUD page (Customers, Orders, Inventory, Products, etc.) is now mostly composition, not new plumbing.

**Nothing new to do here either** — once you `npm install` (for `recharts`) and have your first admin account (Part 5), the Dashboard works immediately against your existing database.

### This session (continued): Admin Panel — every remaining page shipped
- **New backend additions**: `paymentRepository.list()`/`stats()` + `GET /api/admin/payments` and `/summary` (payments list didn't exist before), `GET /api/admin/login-history` (platform-wide, complementing the existing per-user endpoint), `GET /api/admin/system-info` (read-only display of which upload/payment provider is active and whether it's configured — never exposes secrets), and order search now works by order number **or** customer name/email (previously the search box would have silently done nothing).
- **All 17 Admin Panel pages are now live**, each reading and writing through real API routes — no mock data anywhere:
  - **Customers** — search/filter by role & account status, full profile view (orders, lifetime spend, favorites, Club stats, login history), suspend (with optional expiry + reason)/ban/reactivate/delete actions.
  - **Orders** — full detail view, one-tap lifecycle progression (confirm → prepare → out for delivery → delivered), cancel, and a real refund action (restocks inventory, marks payment refunded, notifies the customer).
  - **Inventory** — value/restocked/sold/damaged/wasted summary, low-stock list, full transaction ledger with filtering, and forms to record restocks/damaged/wasted/manual adjustments.
  - **Products & Categories** — full CRUD with multi-image upload (reuses the existing `/api/upload`), category/availability filtering.
  - **Coupons & Discounts** — full CRUD, including scheduled discount windows and product/category scoping.
  - **Club Management** — two tabs: Clubs (member counts, join-window countdowns, force-close) and Chat Rooms (live countdowns, view transcript, force-delete).
  - **Analytics** — highest-spending & most-active customer leaderboards, repeat-customer rate, average customer lifetime value, average order value, best-selling day.
  - **Reviews** — approve/reject/reply/delete, right from a single card-based feed.
  - **Payments** — successful/failed/refunded stats plus a full transaction list.
  - **Notifications** — the admin's own feed (new orders, low-stock alerts, payment failures, Club events), mark-all-read.
  - **Settings** — editable store/Club/chat configuration, plus a read-only System Configuration panel showing which providers are active.
  - **Security** — the full audit log (every admin mutation, who/what/when/IP) and platform-wide login history, tabbed.
- **Honest, known gaps** (flagged rather than silently skipped, in case you want them added later): (1) there's no admin-specific "remove a member from someone else's Club" action wired up — only that Club's own owner can do this today, though an admin can still force-close the whole Club; (2) the low-stock threshold (currently 5 units) isn't yet an editable Setting — it's a constant in the code; (3) notification *types* can't be individually toggled on/off yet, they're always on.
- **Final verification performed**: every backend file (including all routes/services/repositories touched this session) passes `node --check`; all 173 frontend files (hooks, contexts, components, pages) pass a brace/paren/bracket balance check and correctly have `"use client"` where needed; every `@/` import across the entire project — backend and frontend, ~350+ files total — resolves to a real file.

**Nothing new to configure to use any of this** — it all runs on your existing `MONGODB_URI` and existing admin account. `npm install` once more (for `recharts`, if you haven't already since the last entry) and you're set.
