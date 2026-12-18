# Fluidly

Fluidly is a blood donation tracking and blood bank management system. It includes a React frontend and a PHP API backed by MySQL-compatible databases, including TiDB.

## Requirements

- PHP 8.1 or newer with PDO MySQL enabled
- MySQL 8+, MariaDB 10.5+, or TiDB
- Node.js 22 or newer and npm
- Python 3 with `requests` to run the API smoke check

## Local setup with XAMPP

1. Start Apache and MySQL from XAMPP.
2. From the project root, initialize the database and demo records:

   ```powershell
   cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql"
   cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\reference.sql"
   cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\mock_data.sql"
   ```

   `schema.sql` drops and recreates the Fluidly tables. Use it only for a new or empty database. Do not run it against a database with data you need to keep.

3. Build the frontend:

   ```powershell
   cd frontend
   npm ci
   npm run build
   cd ..
   ```

4. Start the app:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\run-local.ps1
   ```

5. Open <http://localhost:8080>.

For a non-default database connection, copy `backend/config.local.example.php` to `backend/config.local.php` and set the connection details there. The local config file is ignored by Git.

If your database was set up before donor rewards were added, apply `database/reward_claims_upgrade.sql`. It adds the reward tables and catalogue without dropping or changing existing records. Do not rerun `schema.sql` to upgrade an existing database. With the default XAMPP port, run `cmd /c "C:\xampp\mysql\bin\mysql.exe --host=127.0.0.1 --port=3306 -u root < database\reward_claims_upgrade.sql"` from the project root.

## Demo accounts

All demo accounts use `password123`.

| Role | Email |
| --- | --- |
| Blood bank admin | `admin1@fluidly.test` |
| Donor | `donor@fluidly.test` |

The demo fixture contains additional donor and patient accounts listed in `database/mock_data.sql`.

## Database setup for TiDB

Create an empty database named `fluidly`, configure its host, port, user, password, and TLS CA in `backend/config.local.php` or environment variables, then run `schema.sql`, `reference.sql`, and optionally `mock_data.sql` in that order. The schema script is destructive: it drops existing application tables before recreating them. The demo seed is for development only; do not load it into a production database.

## Useful commands

```powershell
cd frontend
npm run dev       # Frontend development server; PHP API should run on localhost:8000
npm run build     # Build into backend/public/app
npm run lint      # Check frontend source
```

The API smoke check expects a freshly seeded database and a running PHP API. It creates and updates records as part of its checks, so do not point it at production data:

```powershell
python tests/api_smoke_test.py
```

Before running that check, also seed its second test administrator with `cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\test\second_admin.sql"`.

## Rewards

Donors earn credits after a successful donation. They can spend credits on non-cash thank-you rewards, choose a blood bank for pickup, and receive a claim code. Claims expire after 30 days and are refunded automatically. Blood bank administrators can look up open claims, mark them handed over, or cancel them and refund the donor.
