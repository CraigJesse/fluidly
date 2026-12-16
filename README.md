# Fluidly

### Blood donation tracking for donors, patients, and blood banks

Donors track donations and credits. Patients find and request blood. Blood bank admins manage inventory, requests, drives, and news.

**Built with:** PHP 8.1+ | MySQL 8+ / MariaDB 10.5+ | React | Vite

| Folder | Contents |
|---|---|
| `frontend/` | React and Vite source |
| `backend/` | PHP JSON API and packaged frontend |
| `database/` | Schema, reference data, demo data, and test data |
| `tests/` | API smoke test |

---

## Run locally

**Requirements:** XAMPP with PHP PDO MySQL and MySQL. Node.js is only needed to rebuild the frontend.

### 1. Set up the database

Start MySQL in XAMPP. Start Apache if you plan to use phpMyAdmin.

From PowerShell at the project root, import the schema and reference data:

```powershell
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql"
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\reference.sql"
```

> [!WARNING]
> `schema.sql` drops and recreates the tables. Do not run it on a database with data you need to keep.

To load optional demo accounts and sample data, also run:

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

Keep the terminal open while using the app. Press **Ctrl+C** to stop it. Open <http://localhost:8000>; PHP serves both the frontend and `/api` routes.

### Demo accounts

Available after importing `database/mock_data.sql`. All accounts use `password123`.

| Email | Login role | Account |
|---|---|---|
| `donor@fluidly.test` | Donor | Pedro Santos, O+ |
| `maria@fluidly.test` | Patient | Maria Clara, A- |
| `admin1@fluidly.test` | Blood bank admin | Sta. Mesa Branch |

---

## Host online

Deploy the PHP app to a host with PHP 8.1+ and PDO MySQL. Set the web root to `backend/public`, configure the database, and enable Apache `mod_rewrite` so application pages and `/api/*` reach PHP. For Nginx, configure equivalent routing.

Create a database and import `database/schema.sql`, then `database/reference.sql`. Import `database/mock_data.sql` only if you want demo accounts and sample records. Change or remove the public demo credentials before production use.

### PHP settings

Set these in the host environment or `backend/config.local.php` for local development:

| Setting | Value |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | Values from your MySQL provider |
| `APP_ALLOWED_ORIGINS` | Exact frontend origin, such as `https://fluidly.vercel.app` |
| `SESSION_COOKIE_SECURE` | `1` when using HTTPS |
| `SESSION_COOKIE_SAMESITE` | `Lax` for same-site hosting; `None` for cross-site hosting |

Keep `APP_DEBUG` off in production. To check the deployment, open the site and visit `/api/meta`.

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
