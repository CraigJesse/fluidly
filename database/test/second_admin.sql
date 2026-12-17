-- Test data only: a second blood bank admin (password123) for tests/api_smoke_test.py.
-- Do NOT import this into a hosted or demo database.
USE fluidly;
INSERT INTO users (email, password, is_admin, location_id)
SELECT 'admin2@fluidly.test', password, 1, 2 FROM users WHERE email = 'admin1@fluidly.test';
