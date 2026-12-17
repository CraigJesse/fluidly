# Fluidly

### Blood donation tracking for donors, patients, and blood banks

Donors track donations and credits. Patients find and request blood. Blood bank admins manage inventory, requests, drives, and news.

**Built with:** PHP 8.1+ | MySQL-compatible database | React | Vite

| Folder | Contents |
|---|---|
| `frontend/` | React and Vite source |
| `backend/` | PHP JSON API and packaged frontend |
| `database/` | Schema, reference data, demo data, and test data |
| `tests/` | API smoke test |

---

## Run locally

**Requirements:** XAMPP with PHP PDO MySQL and MySQL. Node.js is only needed to rebuild the frontend.

### 1. Set up the database (first run only)

Start MySQL in XAMPP. Start Apache if you plan to use phpMyAdmin.

From PowerShell at the project root, import the schema and reference data:

```powershell
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql"
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\reference.sql"
```

> [!WARNING]
> `schema.sql` drops and recreates the tables. Run these setup scripts only for a fresh database; rerunning them deletes accounts and app data. Do not run them on a database with data you need to keep.

To load optional demo accounts and sample data, also run this once:

```powershell
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\mock_data.sql"
```

These commands assume XAMPP is installed at `C:\xampp` and MySQL's root account has no password. Adjust the path or credentials if needed, or import the SQL files through phpMyAdmin.

### 2. Configure and start the app

Copy `backend/config.local.example.php` to `backend/config.local.php`. Update the database settings if they differ from your local setup.

Start the app from PowerShell at the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\run-local.ps1
```

Keep the terminal open while using the app. Press **Ctrl+C** to stop it. Open <http://localhost:8000>; PHP serves both the frontend and `/api` routes. MySQL stores accounts and app data separately from the PHP server, so stopping only the app server does not erase data. Keep MySQL running when using the app.

### Demo accounts

Available after importing `database/mock_data.sql`. All accounts use `password123`.

| Email | Login role | Account |
|---|---|---|
| `donor@fluidly.test` | Donor | Pedro Santos, O+ |
| `maria@fluidly.test` | Patient | Maria Clara, A- |
| `admin1@fluidly.test` | Blood bank admin | Sta. Mesa Branch |

---

## Host a demo online

For a simple demo, deploy this repository as a Docker web service on Render and use a hosted MySQL-compatible database such as TiDB Cloud Starter. The root `Dockerfile` builds the React frontend and serves it together with the PHP API, so Vercel is not needed. Viewers only need the public site link; the host and database need one-time configuration by the project owner.

### Database setup

Create a **MySQL-compatible TiDB Cloud Starter** instance and set its spending limit to `0` to stay within the free tier. In TiDB Cloud, open **Connect** and use its connection details and TLS instructions to import these files into a fresh database, in order:

1. `database/schema.sql`
2. `database/reference.sql`
3. `database/mock_data.sql` (optional demo accounts and sample data)

Each file is run once. **Never rerun `schema.sql` against a database with data you want to keep:** it drops and recreates the app tables. TiDB Starter offers a free monthly quota; when it is reached, new connections can be refused until the quota resets or is increased. See [TiDB Starter quotas](https://docs.pingcap.com/tidbcloud/serverless-limitations/) and [TLS connection instructions](https://docs.pingcap.com/tidbcloud/secure-connections-to-serverless-clusters/).

### Deploy on Render

Create a **Web Service** from this GitHub repository, choose **Docker**, and select a plan. Render reads the root `Dockerfile`; it builds the frontend and starts the PHP server on Render's `PORT`. The server binds to `0.0.0.0` as required by Render.

Set these environment variables in the Render service. Get the database values from TiDB Cloud's **Connect** dialog; keep the password private.

| Setting | Purpose |
|---|---|
| `DB_HOST` | TiDB endpoint host |
| `DB_PORT` | `4000` |
| `DB_NAME` | `fluidly` |
| `DB_USER`, `DB_PASS` | TiDB username and password |
| `DB_SSL_CA` | `/etc/ssl/certs/ca-certificates.crt` |
| `SESSION_COOKIE_SECURE` | `1` |
| `APP_DEBUG` | `0` or leave unset |

The app and API share one origin, so leave `APP_ALLOWED_ORIGINS` unset. After deployment, open `/api/meta` to confirm the app can reach TiDB. Render's free web services may sleep when idle, so the first visit after a quiet period can take longer.

**Demo only:** this project currently stores account passwords as plain text, and its admin account page displays them. Use only fake sample data and demo-only passwords. Never use a personal or reused password, or enter real donor or patient information.

### Using Vercel for the frontend

This project has a PHP API. Vercel can host the React frontend, but the PHP API must run on a separate PHP-capable host. Vercel documents PHP through a community runtime that is not officially supported, so hosting the full app on a PHP-capable host is the simpler option for this project. If you split the frontend and API across hosts, set `VITE_API_URL` to the API's full `/api` URL and configure the API's allowed origin and cross-site session cookies for the frontend domain.

Use fake demo data for a temporary presentation site. Take the site down when the presentation is over and remove its hosted database if you no longer need it.

---

## Rebuild the frontend

The compiled frontend is included in `backend/public/app`, so running the app does not require Node.js or `npm install`. To edit and rebuild the React/Vite frontend, install Node.js 22+ and run:

```bash
cd frontend
npm install
npm run build
```

The build updates the packaged files in `backend/public/app`.

## Run the API smoke test

Use a **throwaway database** initialized with `schema.sql`, `reference.sql`, and `mock_data.sql`. Import `database/test/second_admin.sql`, start the PHP API, then run from the project root:

```bash
pip install requests
python tests/api_smoke_test.py
```

## System rules

Blood bags expire after 35 days. Donors must be 16 to 65 and wait 90 days between successful donations. Successful donations earn credits, and approving a request reserves compatible bags. These rules are implemented in `backend/src/`; they are project rules, not medical guidance.
