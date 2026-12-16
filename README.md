# Fluidly: blood donation tracking system

A blood donation tracking system that bridges donors, patients, and blood banks. It allows donors to monitor their activities, for patients to search and acquire blood without hassle, and for the blood bank to monitor both donors activities and patients requests.

**Stack:** React 19 + Vite (frontend) · PHP 8.1+ with PDO (backend API, no framework) · MySQL 8 / MariaDB 10.5+

```
frontend/   React app (pages, components, API client)
backend/    PHP JSON API (public/index.php is the entry point, src/ holds the code)
database/   schema.sql (tables, views) and seed.sql (demo data)
```

## Run it

You need PHP 8.1+, MySQL or MariaDB (XAMPP has both) and Node 20+.

```bash
# 1. database (XAMPP: root with no password)
mysql -u root < database/schema.sql
mysql -u root < database/seed.sql

# 2. backend API on http://localhost:8000
cd backend
php -S localhost:8000 -t public public/index.php

# 3. frontend on http://localhost:5173 (proxies /api to the backend)
cd frontend
npm install
npm run dev
```

Different MySQL login? Copy `backend/config.local.example.php` to `backend/config.local.php` and edit it (or set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`). Set `APP_DEBUG=1` to see database errors in API responses. The PHP `pdo_mysql` extension must be enabled.

### Demo accounts (password for all: `password123`)

| Log in as | Email | What you will see |
|---|---|---|
| Donor | `donor@fluidly.test` | Juan, O+, Silver tier, eligible, signed up for drives |
| Donor | `paolo@fluidly.test` | Paolo, O-, donated 12 days ago, so not eligible yet |
| Patient / requester | `maria@fluidly.test` | Maria, A+, no requests yet |
| Blood bank admin | `admin1@fluidly.test` | Riverside Blood Center |

One sign-up works as both donor and patient (pick the account type at login, switch from the top bar). `seed.sql` uses dates relative to the day you import it, so re-import it if the demo data looks stale.

## Deploy the frontend to Vercel

The React/Vite frontend is ready to deploy on Vercel. The PHP API and MySQL database need a separate PHP-capable host and a managed MySQL service; Vercel will serve the frontend and route client-side URLs to `index.html`.

1. Push this repository to GitHub and import it as a Vercel project.
2. Set **Root Directory** to `frontend` and leave the Vite build settings at their detected values (`npm run build`, output directory `dist`).
3. Add `VITE_API_URL` in Vercel's Environment Variables. Set it to the public API URL including `/api`, for example `https://api.example.com/api`.
4. Deploy the PHP backend on a PHP host and import `database/schema.sql` and `database/seed.sql` into a reachable MySQL database.
5. Configure the backend environment variables `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASS`. Set `APP_ALLOWED_ORIGINS` to the exact Vercel site origin (no path), such as `https://your-project.vercel.app`. For cross-site frontend/API domains, set `SESSION_COOKIE_SAMESITE=None` and `SESSION_COOKIE_SECURE=1` so the credentialed session cookie can be sent over HTTPS.
6. Redeploy the frontend after setting `VITE_API_URL`, since Vite embeds that value in the built assets.

Use the Vercel project URL or a custom domain as an exact allowed origin. Add additional origins as a comma-separated list in `APP_ALLOWED_ORIGINS`; do not use `*` with credentialed requests. For reliable browser sessions, use a custom domain setup where the frontend and API are under the same site (for example, `app.example.com` and `api.example.com`).

Vercel's SPA rewrite is in `frontend/vercel.json`; Netlify's build and SPA rewrite are in `netlify.toml`. The local Vite proxy still handles `/api` during development. The API itself is not deployed by either static frontend project.

### Deploy the frontend to Netlify instead

Import the same repository into Netlify. The root `netlify.toml` sets the base directory to `frontend`, builds with `npm run build`, publishes `dist`, and adds the SPA fallback. Add `VITE_API_URL` in the Netlify site's environment variables and add the exact Netlify site origin (for example, `https://your-site.netlify.app`) to the backend's `APP_ALLOWED_ORIGINS`. Netlify's Vite guide uses the same build command and publish directory. ([Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/))

## Features (from the system overview)

**Home page (public):** blood bank list with details and live stock per type, filter by blood type (exact or compatible) · blood donation activities (drives) with search · blood information and news with search and categories.

**Donor:** dashboard · blood donation activity (past donations with when/where/lab result/bag, future donations from drive sign-ups) · blood compatibility by type · credit system (balance, tier, progress, history) · request blood · pay with credits.

**Patient / requester:** compatible blood search by bank · request form · tracking system (status timeline: waiting for review, no stock yet, approved, fulfilled, rejected, cancelled) · payment as an individual, through an organization, or with credits · messages with the blood bank.

**Blood bank admin** (each admin sees only their own bank): inventory with summary counts (stock by type, reserved, expiring soon, expired, pending requests, donations this month) · review and process requests (approve reserves the oldest compatible bags first, reject with a reason, release, cancel) · donation records with donor info and the bags taken · record donations for first-time or returning donors, with the chemistry test result · post drives and news, edit the blood bank's public details.

### Rules in the system (all in `backend/src/core.php`)

- Whole blood shelf life 35 days; bags past expiry are marked expired automatically.
- Donors must be 16 to 65 and wait 90 days between donations.
- A donation whose chemistry test **passes** is stored as a bag and earns 100 credits per unit (plus a tier bonus: Silver +10%, Gold +25%, Platinum +50%, from 300 / 600 / 1000 lifetime points). A **failed** test stores nothing and earns nothing.
- A request needs 100 credits per unit when paid with credits. Credits are charged when the blood bank approves it and refunded if an approved request is cancelled.
- Request flow follows the flowchart: submit, system checks inventory (compatible blood found goes to review, otherwise it is marked "no stock yet"), blood bank approves or rejects, the requester sees the decision.

## Database

Follows the **final revision ERD** (`donor`, `patient`, `blood_type`, `blood_unit`, `donation`, `donation_location`, `credit_account`, `request_form`, `blood_release`) and adds what the features need:

| Added | Why |
|---|---|
| `users` | logins; admins are tied to exactly one blood bank |
| `blood_compatibility`, `credit_tier`, `credit_transaction` | compatibility lookup, tiers, credit history |
| `request_status_log`, `request_message` | tracking timeline and the requester/blood bank messages |
| `donation_drive`, `drive_signup`, `news` | home page activities and information |
| `donation.test_result`, `request_form` payment, location and review columns | flowchart steps (lab test, payment methods, admin review) |
| `donor.illness_history`, `donation_location` contact and hours | donor form in the flowchart, bank details on the home page |

`blood_release` rows are created when a request is approved (bag reserved, `released_date` empty) and filled in when the blood is handed over. `v_available_stock` is the view behind every stock count.

## Tests

```bash
mysql -u root < database/schema.sql && mysql -u root < database/seed.sql
python backend/tests/api_smoke_test.py     # about 55 checks against the running API
cd frontend && npm run lint && npm run build
```

## Not built yet (listed as "to be discussed" in the overview)

AI integration, and chat between donors and blood banks (only the request-level messages between requester and blood bank exist). Email/SMS notifications are also not wired up.
