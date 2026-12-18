-- Demo records translated from the mock.js fixture in the supplied project ZIP.
-- Import after schema.sql and reference.sql. Every demo login uses password123.
-- The source mock has no backend-only fields; this file maps its people, history,
-- requests, credits, and per-type bags into the live MySQL model.
SET NAMES utf8mb4;
USE fluidly;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TEMPORARY TABLE mock_sequence (n TINYINT UNSIGNED PRIMARY KEY);
INSERT INTO mock_sequence (n) VALUES
(0),(1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12),
(13),(14),(15),(16),(17),(18),(19),(20),(21),(22),(23),(24),(25);
CREATE TEMPORARY TABLE mock_history_sequence (n TINYINT UNSIGNED PRIMARY KEY);
INSERT INTO mock_history_sequence (n) VALUES (0),(1),(2),(3);
CREATE TEMPORARY TABLE mock_bag_sequence (n TINYINT UNSIGNED PRIMARY KEY);
INSERT INTO mock_bag_sequence (n) VALUES
(0),(1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12),(13),(14),(15),(16),(17),(18),(19),(20),
(21),(22),(23),(24),(25),(26),(27),(28),(29),(30),(31),(32),(33),(34),(35),(36),(37),(38),(39),(40),(41),(42);
CREATE TEMPORARY TABLE mock_stock (
  type_index TINYINT UNSIGNED PRIMARY KEY,
  available_units SMALLINT UNSIGNED NOT NULL,
  reserved_units SMALLINT UNSIGNED NOT NULL,
  expiring_soon SMALLINT UNSIGNED NOT NULL,
  expired_units SMALLINT UNSIGNED NOT NULL
);
INSERT INTO mock_stock (type_index, available_units, reserved_units, expiring_soon, expired_units) VALUES
(0, 24, 6, 3, 2), (1, 8, 2, 1, 0), (2, 18, 4, 2, 1), (3, 4, 1, 1, 0),
(4, 32, 8, 4, 3), (5, 6, 3, 2, 1), (6, 12, 2, 1, 0), (7, 2, 0, 0, 0);

CREATE TEMPORARY TABLE mock_person (
  person_index TINYINT UNSIGNED PRIMARY KEY,
  name VARCHAR(120) NOT NULL
);
INSERT INTO mock_person (person_index, name) VALUES
(0, 'John Doe'), (1, 'Maria Clara'), (2, 'Juan Luna'), (3, 'Ana Reyes'),
(4, 'Pedro Santos'), (5, 'Liza Cruz'), (6, 'Mark Garcia'), (7, 'Rosa Lim'),
(8, 'Carlo Mendoza'), (9, 'Bea Navarro'), (10, 'Rico Ramos'), (11, 'Gina Flores'),
(12, 'Paolo Tan'), (13, 'Nina Castro'), (14, 'Leo Aquino'), (15, 'Tina Bautista'),
(16, 'Eric Diaz'), (17, 'Joy Villanueva'), (18, 'Ken Soriano'), (19, 'Lara Pascual'),
(20, 'Ivan Ocampo'), (21, 'Mia Salazar'), (22, 'Dan Rivera'), (23, 'Sam Torres'),
(24, 'Ella Dizon'), (25, 'Noel Padilla');

-- The mock fixture contains no credentials or admin record. Add one demo admin
-- and 26 accounts so each mock person can switch between donor and patient roles.
INSERT INTO users (user_id, email, password, is_admin, location_id) VALUES
(1, 'admin1@fluidly.test', 'password123', 1, 1);

INSERT INTO users (user_id, email, password, is_admin, location_id)
SELECT p.person_index + 2,
       CASE p.person_index
         WHEN 4 THEN 'donor@fluidly.test' -- Pedro Santos is O+, used by the API smoke check
         WHEN 1 THEN 'maria@fluidly.test'
         ELSE CONCAT(REPLACE(LOWER(p.name), ' ', '.'), '@gmail.com')
       END,
       'password123', 0, NULL
FROM mock_person p ORDER BY p.person_index;

-- DONORS: 26 fixture records. Blood type follows TYPE_LABELS[i % 8].
INSERT INTO donor (donor_id, user_id, name, birthday, sex, address, bloodtype_id, contact_number, email, illness_history)
SELECT p.person_index + 1,
       p.person_index + 2,
       p.name,
       '2000-12-02',
       IF(MOD(p.person_index, 3) = 0, 'Male', 'Female'),
       'Sta. Mesa, Manila',
       CASE MOD(p.person_index, 8)
         WHEN 0 THEN 1 WHEN 1 THEN 2 WHEN 2 THEN 3 WHEN 3 THEN 4
         WHEN 4 THEN 7 WHEN 5 THEN 8 WHEN 6 THEN 5 ELSE 6
       END,
       CONCAT('09', LPAD(10 + MOD(p.person_index, 80), 2, '0'), ' ',
              LPAD(MOD(100 + p.person_index * 7, 1000), 3, '0'), ' ',
              LPAD(MOD(1000 + p.person_index * 13, 10000), 4, '0')),
       CONCAT(REPLACE(LOWER(p.name), ' ', '.'), '@gmail.com'),
       NULL
FROM mock_person p ORDER BY p.person_index;

-- PATIENTS: the mock fixture uses a five-name offset and its own blood-type cycle.
INSERT INTO patient (patient_id, user_id, name, birthday, sex, email, bloodtype_id, contact_number, illness_history, address)
SELECT s.n + 1,
       MOD(s.n + 5, 26) + 2,
       p.name,
       '2000-12-02',
       IF(MOD(s.n, 2) = 0, 'Female', 'Male'),
       CONCAT(REPLACE(LOWER(p.name), ' ', '.'), '@gmail.com'),
       CASE MOD(s.n + 3, 8)
         WHEN 0 THEN 1 WHEN 1 THEN 2 WHEN 2 THEN 3 WHEN 3 THEN 4
         WHEN 4 THEN 7 WHEN 5 THEN 8 WHEN 6 THEN 5 ELSE 6
       END,
       CONCAT('09', LPAD(10 + MOD(s.n + 9, 80), 2, '0'), ' ',
              LPAD(MOD(100 + (s.n + 9) * 7, 1000), 3, '0'), ' ',
              LPAD(MOD(1000 + (s.n + 9) * 13, 10000), 4, '0')),
       'Sta. Mesa Manila',
       'Sta. Mesa, Manila'
FROM mock_sequence s
JOIN mock_person p ON p.person_index = MOD(s.n + 5, 26)
ORDER BY s.n;

-- DONATIONS: 26 rows from DONATIONS. Dates move with the day the fixture is imported.
INSERT INTO donation (donation_id, donor_id, location_id, donation_date, units_donated, test_result, recorded_by, notes)
SELECT s.n + 1,
       MOD(s.n, 20) + 1,
       MOD(s.n, 4) + 1,
       DATE_SUB(NOW(), INTERVAL s.n DAY),
       1,
       'passed',
       1,
       CONCAT('Mock donation DN-', 1001 + s.n)
FROM mock_sequence s ORDER BY s.n;

-- BLOOD BAGS: create real rows from the mock BLOOD_TYPES stock totals.
-- The source's per-type bag generator is separate from those totals, so the
-- totals are used here to keep the live inventory summaries consistent.
INSERT INTO blood_unit (bag_number, donation_id, bloodtype_id, collected_date, expiry_date, status)
SELECT CONCAT('BG-', m.type_index + 1, 100 + s.n),
       m.type_index + 1,
       CASE m.type_index
         WHEN 0 THEN 1 WHEN 1 THEN 2 WHEN 2 THEN 3 WHEN 3 THEN 4
         WHEN 4 THEN 7 WHEN 5 THEN 8 WHEN 6 THEN 5 ELSE 6
       END,
       CASE
         WHEN s.n < m.expiring_soon THEN DATE_SUB(DATE_ADD(CURDATE(), INTERVAL (s.n + 1) DAY), INTERVAL 35 DAY)
         WHEN s.n < m.available_units THEN DATE_SUB(CURDATE(), INTERVAL 10 DAY)
         WHEN s.n < m.available_units + m.reserved_units THEN DATE_SUB(CURDATE(), INTERVAL 10 DAY)
         ELSE DATE_SUB(CURDATE(), INTERVAL 40 DAY)
       END,
       CASE
         WHEN s.n < m.expiring_soon THEN DATE_ADD(CURDATE(), INTERVAL (s.n + 1) DAY)
         WHEN s.n < m.available_units + m.reserved_units THEN DATE_ADD(CURDATE(), INTERVAL 25 DAY)
         ELSE DATE_SUB(CURDATE(), INTERVAL 5 DAY)
       END,
       CASE
         WHEN s.n < m.available_units THEN 'available'
         WHEN s.n < m.available_units + m.reserved_units THEN 'reserved'
         ELSE 'expired'
       END
FROM mock_stock m
JOIN mock_bag_sequence s ON s.n < m.available_units + m.reserved_units + m.expired_units
ORDER BY m.type_index, s.n;

-- CREDITS: demo balances are large enough to make the rewards catalogue usable.
INSERT INTO credit_account (donor_id, credit_points, lifetime_points)
SELECT s.n + 1, 200 + MOD(s.n, 9) * 100, 200 + MOD(s.n, 9) * 100
FROM mock_sequence s ORDER BY s.n;
INSERT INTO credit_transaction (donor_id, points, reason)
SELECT donor_id, credit_points, 'Demo account opening credits' FROM credit_account ORDER BY donor_id;

-- REQUESTS: 26 entries from REQUESTS, assigned to the matching mock patient name.
-- Processing is represented as pending with an explanatory note because the
-- current request workflow has no separate processing status.
INSERT INTO request_form (request_id, patient_id, donor_id, bloodtype_id, location_id, request_date, units_needed,
                         status, payment_method, organization_name, payment_status, notes, admin_note, reviewed_by, reviewed_at)
SELECT s.n + 1,
       MOD(s.n + 23, 26) + 1,
       NULL,
       CASE MOD(s.n, 8)
         WHEN 0 THEN 1 WHEN 1 THEN 2 WHEN 2 THEN 3 WHEN 3 THEN 4
         WHEN 4 THEN 7 WHEN 5 THEN 8 WHEN 6 THEN 5 ELSE 6
       END,
       MOD(s.n, 4) + 1,
       DATE_SUB(NOW(), INTERVAL s.n DAY),
       MOD(s.n, 4) + 1,
       CASE MOD(s.n, 5)
         WHEN 0 THEN 'pending' WHEN 1 THEN 'approved' WHEN 2 THEN 'pending'
         WHEN 3 THEN 'fulfilled' ELSE 'cancelled'
       END,
       'individual', NULL,
       IF(MOD(s.n, 5) = 3, 'paid', 'unpaid'),
       CONCAT('Mock request RQ-', 5001 + s.n),
       IF(MOD(s.n, 5) = 2, 'Source mock status: Processing.', NULL),
       IF(MOD(s.n, 5) IN (1, 3), 1, NULL),
       IF(MOD(s.n, 5) IN (1, 3), DATE_SUB(NOW(), INTERVAL s.n DAY), NULL)
FROM mock_sequence s ORDER BY s.n;

-- PATIENT REQUEST HISTORY: the mock PATIENTS fixture contains 1-4 earlier
-- requests per person. Add those as request_form rows after the 26 main requests.
INSERT INTO request_form (request_id, patient_id, donor_id, bloodtype_id, location_id, request_date, units_needed,
                         status, payment_method, organization_name, payment_status, notes, admin_note, reviewed_by, reviewed_at)
SELECT 27 + FLOOR(s.n / 4) * 10 +
         CASE MOD(s.n, 4) WHEN 0 THEN 0 WHEN 1 THEN 1 WHEN 2 THEN 3 ELSE 6 END + h.n,
       s.n + 1,
       NULL,
       p.bloodtype_id,
       MOD(s.n, 4) + 1,
       DATE_SUB(NOW(), INTERVAL (s.n + h.n * 5) DAY),
       MOD(s.n + h.n, 4) + 1,
       CASE MOD(s.n + h.n, 4)
         WHEN 0 THEN 'fulfilled' WHEN 1 THEN 'pending'
         WHEN 2 THEN 'unavailable' ELSE 'fulfilled'
       END,
       'individual', NULL,
       IF(MOD(s.n + h.n, 4) IN (0, 3), 'paid', 'unpaid'),
       CONCAT('Mock patient history RQ-', 3001 + s.n * 10 + h.n),
       IF(MOD(s.n + h.n, 4) = 2, 'No compatible units were available at the time.', NULL),
       IF(MOD(s.n + h.n, 4) IN (0, 2, 3), 1, NULL),
       IF(MOD(s.n + h.n, 4) IN (0, 2, 3), DATE_SUB(NOW(), INTERVAL (s.n + h.n * 5) DAY), NULL)
FROM mock_sequence s
JOIN mock_history_sequence h ON h.n < 1 + MOD(s.n, 4)
JOIN patient p ON p.patient_id = s.n + 1
ORDER BY s.n, h.n;

INSERT INTO request_status_log (request_id, status, note, changed_by, changed_at)
SELECT s.n + 1,
       CASE MOD(s.n, 5)
         WHEN 0 THEN 'pending' WHEN 1 THEN 'approved' WHEN 2 THEN 'pending'
         WHEN 3 THEN 'fulfilled' ELSE 'cancelled'
       END,
       CONCAT('Mock request RQ-', 5001 + s.n),
       IF(MOD(s.n, 5) IN (1, 3), 1, NULL),
       DATE_SUB(NOW(), INTERVAL s.n DAY)
FROM mock_sequence s ORDER BY s.n;

INSERT INTO request_status_log (request_id, status, note, changed_by, changed_at)
SELECT 27 + FLOOR(s.n / 4) * 10 +
         CASE MOD(s.n, 4) WHEN 0 THEN 0 WHEN 1 THEN 1 WHEN 2 THEN 3 ELSE 6 END + h.n,
       CASE MOD(s.n + h.n, 4)
         WHEN 0 THEN 'fulfilled' WHEN 1 THEN 'pending'
         WHEN 2 THEN 'unavailable' ELSE 'fulfilled'
       END,
       CONCAT('Mock patient history RQ-', 3001 + s.n * 10 + h.n),
       IF(MOD(s.n + h.n, 4) IN (0, 2, 3), 1, NULL),
       DATE_SUB(NOW(), INTERVAL (s.n + h.n * 5) DAY)
FROM mock_sequence s
JOIN mock_history_sequence h ON h.n < 1 + MOD(s.n, 4)
ORDER BY s.n, h.n;

-- The supplied mock.js has no drive fixtures, but the live donor dashboard
-- includes drive sign-ups. Add one small event so that screen is demonstrable.
INSERT INTO donation_drive (drive_id, location_id, title, description, venue, drive_date, start_time, end_time, slots)
VALUES (1, 1, 'Sta. Mesa Mock Donation Day', 'Sample event for the donor dashboard.', 'Sta. Mesa Branch', DATE_ADD(CURDATE(), INTERVAL 7 DAY), '09:00', '15:00', 40);
INSERT INTO drive_signup (drive_id, donor_id) VALUES (1, 5);

DROP TEMPORARY TABLE mock_person;
DROP TEMPORARY TABLE mock_history_sequence;
DROP TEMPORARY TABLE mock_bag_sequence;
DROP TEMPORARY TABLE mock_stock;
DROP TEMPORARY TABLE mock_sequence;
SET FOREIGN_KEY_CHECKS = 1;
