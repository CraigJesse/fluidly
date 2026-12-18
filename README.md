How to run

First run XAMPP then run MySQL

then run this on projects terminal
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql"
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\reference.sql"
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\mock_data.sql"
powershell -ExecutionPolicy Bypass -File .\run-local.ps1

then type in browser "http://localhost:"

admin creds are
- Email: admin1@fluidly.test
- Password: password123
- Role: Blood bank admin"