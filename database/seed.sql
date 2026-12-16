-- Fluidly demo data. Run after schema.sql. Dates are relative to the day you import,
-- so the demo always has upcoming drives, fresh stock and a few expiring bags.
-- Every demo account uses the password: password123
-- Sections: reference data, accounts/profiles, donation and inventory history,
-- credits, drives/sign-ups, and public news.
SET NAMES utf8mb4;
USE fluidly;
SET FOREIGN_KEY_CHECKS = 0;

-- REFERENCE DATA: blood types, compatibility rules, credit tiers, and blood banks.
INSERT INTO blood_type (blood_group, rh_factor) VALUES ('A', '+'), ('A', '-'), ('B', '+'), ('B', '-'), ('AB', '+'), ('AB', '-'), ('O', '+'), ('O', '-');
INSERT INTO blood_compatibility (donor_type_id, recipient_type_id) VALUES (1, 1), (1, 5), (2, 1), (2, 2), (2, 5), (2, 6), (3, 3), (3, 5), (4, 3), (4, 4), (4, 5), (4, 6), (5, 5), (6, 5), (6, 6), (7, 1), (7, 3), (7, 5), (7, 7), (8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (8, 6), (8, 7), (8, 8);
INSERT INTO credit_tier (tier_name, min_points, bonus_pct) VALUES ('Bronze', 0, 0), ('Silver', 300, 10), ('Gold', 600, 25), ('Platinum', 1000, 50);
INSERT INTO donation_location (location_name, address, city, contact_number, email, operating_hours, description) VALUES
('Riverside Blood Center', '12 Caruncho Ave', 'Pasig City', '(02) 8555-0101', 'riverside@fluidly.test', 'Mon-Sat, 8:00 AM - 5:00 PM', 'Walk-in donations and same-day requests. Hospital-grade cold chain.'),
('Sta. Mesa Community Blood Bank', 'Ramon Magsaysay Blvd', 'Manila', '(02) 8555-0102', 'stamesa@fluidly.test', 'Mon-Fri, 7:30 AM - 4:30 PM', 'Community blood bank near the university belt. Donor lounge on the ground floor.'),
('Marikina Valley Blood Service', 'Shoe Ave, Sto. Nino', 'Marikina City', '(02) 8555-0103', 'marikina@fluidly.test', 'Mon-Sun, 24 hours', 'Round-the-clock service for emergency requests.'),
('Taft Avenue Blood Bank', 'Taft Ave cor. Pedro Gil', 'Manila', '(02) 8555-0104', 'taft@fluidly.test', 'Tue-Sun, 9:00 AM - 6:00 PM', 'Specializes in rare types and apheresis donors.');

-- ACCOUNTS: one blood bank admin and demo user logins. All passwords are password123.
-- Explicit IDs keep donor/patient relationships below intact after removing the other admin accounts.
INSERT INTO users (user_id, email, password_hash, is_admin, location_id) VALUES
(1, 'admin1@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 1, 1),
(5, 'donor@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(6, 'maria@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(7, 'carlo@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(8, 'angela@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(9, 'paolo@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(10, 'bea@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(11, 'rico@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(12, 'joy@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(13, 'ramon@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL),
(14, 'liza@fluidly.test', '$2y$10$evK28AkmTgbcsmfybL3qP.kLDkyH24dZuJnc23PgrlQ51FJnlVulm', 0, NULL);

-- DONOR PROFILES: online donors plus walk-in donors without user accounts.
INSERT INTO donor (user_id, name, birthday, sex, address, bloodtype_id, contact_number, email, illness_history) VALUES
(5, 'Juan Dela Cruz', '1999-04-12', 'Male', 'Sta. Mesa, Manila', 7, '0917-555-0100', 'donor@fluidly.test', NULL),
(6, 'Maria Santos', '1996-09-03', 'Female', 'Pasig City', 1, '0917-555-0101', 'maria@fluidly.test', 'Mild asthma (childhood)'),
(7, 'Carlo Reyes', '2001-01-21', 'Male', 'Marikina City', 3, '0917-555-0102', 'carlo@fluidly.test', NULL),
(8, 'Angela Lim', '1994-12-30', 'Female', 'Mandaluyong City', 5, '0917-555-0103', 'angela@fluidly.test', NULL),
(9, 'Paolo Garcia', '1990-06-18', 'Male', 'Quezon City', 8, '0917-555-0104', 'paolo@fluidly.test', NULL),
(10, 'Bea Navarro', '2000-03-09', 'Female', 'Manila', 4, '0917-555-0105', 'bea@fluidly.test', NULL),
(11, 'Rico Mendoza', '1988-11-11', 'Male', 'Pasig City', 2, '0917-555-0106', 'rico@fluidly.test', 'Seasonal allergies'),
(12, 'Joy Villanueva', '1998-07-27', 'Female', 'Taguig City', 7, '0917-555-0107', 'joy@fluidly.test', NULL),
(13, 'Ramon Aquino', '1985-02-14', 'Male', 'Manila', 6, '0917-555-0108', 'ramon@fluidly.test', NULL),
(14, 'Liza Ocampo', '1993-05-05', 'Female', 'Marikina City', 1, '0917-555-0109', 'liza@fluidly.test', NULL),
(NULL, 'Ben Torres', '1979-08-08', 'Male', 'Pasig City', 7, '0917-555-0110', NULL, NULL),
(NULL, 'Nina Cruz', '1997-10-10', 'Female', 'Manila', 3, '0917-555-0111', NULL, NULL),
(NULL, 'Dante Ramos', '1982-01-30', 'Male', 'Marikina City', 1, '0917-555-0112', NULL, NULL),
(NULL, 'Batch donor (A+)', '1990-01-01', 'Male', 'Blood bank records', 1, '0917-555-0113', NULL, NULL),
(NULL, 'Batch donor (A-)', '1990-01-01', 'Male', 'Blood bank records', 2, '0917-555-0114', NULL, NULL),
(NULL, 'Batch donor (B+)', '1990-01-01', 'Male', 'Blood bank records', 3, '0917-555-0115', NULL, NULL),
(NULL, 'Batch donor (B-)', '1990-01-01', 'Male', 'Blood bank records', 4, '0917-555-0116', NULL, NULL),
(NULL, 'Batch donor (AB+)', '1990-01-01', 'Male', 'Blood bank records', 5, '0917-555-0117', NULL, NULL),
(NULL, 'Batch donor (AB-)', '1990-01-01', 'Male', 'Blood bank records', 6, '0917-555-0118', NULL, NULL),
(NULL, 'Batch donor (O+)', '1990-01-01', 'Male', 'Blood bank records', 7, '0917-555-0119', NULL, NULL),
(NULL, 'Batch donor (O-)', '1990-01-01', 'Male', 'Blood bank records', 8, '0917-555-0120', NULL, NULL);

-- PATIENT PROFILES: requester information for demo accounts.
INSERT INTO patient (user_id, name, birthday, sex, email, bloodtype_id, contact_number, illness_history, address) VALUES
(5, 'Juan Dela Cruz', '1999-04-12', 'Male', 'donor@fluidly.test', 7, '0918-555-0100', NULL, 'Sta. Mesa, Manila'),
(6, 'Maria Santos', '1996-09-03', 'Female', 'maria@fluidly.test', 1, '0918-555-0101', 'Mild asthma (childhood)', 'Pasig City'),
(7, 'Carlo Reyes', '2001-01-21', 'Male', 'carlo@fluidly.test', 3, '0918-555-0102', NULL, 'Marikina City'),
(8, 'Angela Lim', '1994-12-30', 'Female', 'angela@fluidly.test', 5, '0918-555-0103', NULL, 'Mandaluyong City'),
(9, 'Paolo Garcia', '1990-06-18', 'Male', 'paolo@fluidly.test', 8, '0918-555-0104', NULL, 'Quezon City'),
(10, 'Bea Navarro', '2000-03-09', 'Female', 'bea@fluidly.test', 4, '0918-555-0105', NULL, 'Manila'),
(11, 'Rico Mendoza', '1988-11-11', 'Male', 'rico@fluidly.test', 2, '0918-555-0106', 'Seasonal allergies', 'Pasig City'),
(12, 'Joy Villanueva', '1998-07-27', 'Female', 'joy@fluidly.test', 7, '0918-555-0107', NULL, 'Taguig City'),
(13, 'Ramon Aquino', '1985-02-14', 'Male', 'ramon@fluidly.test', 6, '0918-555-0108', NULL, 'Manila'),
(14, 'Liza Ocampo', '1993-05-05', 'Female', 'liza@fluidly.test', 1, '0918-555-0109', NULL, 'Marikina City');

-- DONATION HISTORY: past visits and chemistry test results, including one failure.
INSERT INTO donation (donor_id, location_id, donation_date, units_donated, test_result, recorded_by) VALUES
(1, 1, DATE_SUB(NOW(), INTERVAL 300 DAY), 1, 'passed', 1),
(1, 1, DATE_SUB(NOW(), INTERVAL 200 DAY), 1, 'passed', 1),
(1, 3, DATE_SUB(NOW(), INTERVAL 100 DAY), 1, 'passed', 1),
(2, 4, DATE_SUB(NOW(), INTERVAL 160 DAY), 1, 'passed', 1),
(2, 4, DATE_SUB(NOW(), INTERVAL 70 DAY), 1, 'passed', 1),
(3, 1, DATE_SUB(NOW(), INTERVAL 300 DAY), 1, 'passed', 1),
(3, 1, DATE_SUB(NOW(), INTERVAL 190 DAY), 1, 'passed', 1),
(3, 3, DATE_SUB(NOW(), INTERVAL 80 DAY), 1, 'passed', 1),
(4, 1, DATE_SUB(NOW(), INTERVAL 120 DAY), 1, 'passed', 1),
(5, 4, DATE_SUB(NOW(), INTERVAL 260 DAY), 1, 'passed', 1),
(5, 4, DATE_SUB(NOW(), INTERVAL 170 DAY), 1, 'passed', 1),
(5, 1, DATE_SUB(NOW(), INTERVAL 50 DAY), 1, 'passed', 1),
(5, 3, DATE_SUB(NOW(), INTERVAL 12 DAY), 1, 'passed', 1),
(6, 1, DATE_SUB(NOW(), INTERVAL 40 DAY), 1, 'failed', 1),
(7, 3, DATE_SUB(NOW(), INTERVAL 95 DAY), 1, 'passed', 1),
(11, 1, DATE_SUB(NOW(), INTERVAL 150 DAY), 1, 'passed', 1),
(11, 1, DATE_SUB(NOW(), INTERVAL 30 DAY), 1, 'passed', 1),
(12, 1, DATE_SUB(NOW(), INTERVAL 5 DAY), 1, 'passed', 1),
(13, 1, DATE_SUB(NOW(), INTERVAL 3 DAY), 1, 'passed', 1);

-- BLOOD BAGS FROM DONATION HISTORY: includes expired bags and usable stock.
INSERT INTO blood_unit (bag_number, donation_id, bloodtype_id, collected_date, expiry_date, status) VALUES
('L1-200001-01', 1, 7, DATE_SUB(CURDATE(), INTERVAL 300 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 300 DAY), INTERVAL 35 DAY), 'expired'),
('L1-200002-01', 2, 7, DATE_SUB(CURDATE(), INTERVAL 200 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 200 DAY), INTERVAL 35 DAY), 'expired'),
('L3-200003-01', 3, 7, DATE_SUB(CURDATE(), INTERVAL 100 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 100 DAY), INTERVAL 35 DAY), 'expired'),
('L4-200004-01', 4, 1, DATE_SUB(CURDATE(), INTERVAL 160 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 160 DAY), INTERVAL 35 DAY), 'expired'),
('L4-200005-01', 5, 1, DATE_SUB(CURDATE(), INTERVAL 70 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 70 DAY), INTERVAL 35 DAY), 'expired'),
('L1-200006-01', 6, 3, DATE_SUB(CURDATE(), INTERVAL 300 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 300 DAY), INTERVAL 35 DAY), 'expired'),
('L1-200007-01', 7, 3, DATE_SUB(CURDATE(), INTERVAL 190 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 190 DAY), INTERVAL 35 DAY), 'expired'),
('L3-200008-01', 8, 3, DATE_SUB(CURDATE(), INTERVAL 80 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 80 DAY), INTERVAL 35 DAY), 'expired'),
('L1-200009-01', 9, 5, DATE_SUB(CURDATE(), INTERVAL 120 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 120 DAY), INTERVAL 35 DAY), 'expired'),
('L4-200010-01', 10, 8, DATE_SUB(CURDATE(), INTERVAL 260 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 260 DAY), INTERVAL 35 DAY), 'expired'),
('L4-200011-01', 11, 8, DATE_SUB(CURDATE(), INTERVAL 170 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 170 DAY), INTERVAL 35 DAY), 'expired'),
('L1-200012-01', 12, 8, DATE_SUB(CURDATE(), INTERVAL 50 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 50 DAY), INTERVAL 35 DAY), 'expired'),
('L3-200013-01', 13, 8, DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 12 DAY), INTERVAL 35 DAY), 'available'),
('L3-200015-01', 15, 2, DATE_SUB(CURDATE(), INTERVAL 95 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 95 DAY), INTERVAL 35 DAY), 'expired'),
('L1-200016-01', 16, 7, DATE_SUB(CURDATE(), INTERVAL 150 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 150 DAY), INTERVAL 35 DAY), 'expired'),
('L1-200017-01', 17, 7, DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 30 DAY), INTERVAL 35 DAY), 'available'),
('L1-200018-01', 18, 3, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 5 DAY), INTERVAL 35 DAY), 'available'),
('L1-200019-01', 19, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 3 DAY), INTERVAL 35 DAY), 'available');

-- EXTRA SEED DONATIONS: synthetic donations used to fill blood bank inventory dashboards.
INSERT INTO donation (donor_id, location_id, donation_date, units_donated, test_result, recorded_by, notes) VALUES
(20, 1, DATE_SUB(NOW(), INTERVAL 9 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 1, DATE_SUB(NOW(), INTERVAL 14 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 1, DATE_SUB(NOW(), INTERVAL 31 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 1, DATE_SUB(NOW(), INTERVAL 25 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 1, DATE_SUB(NOW(), INTERVAL 24 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 1, DATE_SUB(NOW(), INTERVAL 16 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 1, DATE_SUB(NOW(), INTERVAL 2 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 1, DATE_SUB(NOW(), INTERVAL 2 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 1, DATE_SUB(NOW(), INTERVAL 19 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 1, DATE_SUB(NOW(), INTERVAL 8 DAY), 1, 'passed', 1, 'Seed stock'),
(16, 1, DATE_SUB(NOW(), INTERVAL 3 DAY), 1, 'passed', 1, 'Seed stock'),
(16, 1, DATE_SUB(NOW(), INTERVAL 1 DAY), 1, 'passed', 1, 'Seed stock'),
(16, 1, DATE_SUB(NOW(), INTERVAL 30 DAY), 1, 'passed', 1, 'Seed stock'),
(21, 1, DATE_SUB(NOW(), INTERVAL 21 DAY), 1, 'passed', 1, 'Seed stock'),
(18, 1, DATE_SUB(NOW(), INTERVAL 21 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 2, DATE_SUB(NOW(), INTERVAL 28 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 2, DATE_SUB(NOW(), INTERVAL 28 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 2, DATE_SUB(NOW(), INTERVAL 13 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 2, DATE_SUB(NOW(), INTERVAL 4 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 2, DATE_SUB(NOW(), INTERVAL 17 DAY), 1, 'passed', 1, 'Seed stock'),
(16, 2, DATE_SUB(NOW(), INTERVAL 13 DAY), 1, 'passed', 1, 'Seed stock'),
(16, 2, DATE_SUB(NOW(), INTERVAL 25 DAY), 1, 'passed', 1, 'Seed stock'),
(15, 2, DATE_SUB(NOW(), INTERVAL 28 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 3, DATE_SUB(NOW(), INTERVAL 10 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 3, DATE_SUB(NOW(), INTERVAL 4 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 3, DATE_SUB(NOW(), INTERVAL 7 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 3, DATE_SUB(NOW(), INTERVAL 5 DAY), 1, 'passed', 1, 'Seed stock'),
(20, 3, DATE_SUB(NOW(), INTERVAL 9 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 3, DATE_SUB(NOW(), INTERVAL 3 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 3, DATE_SUB(NOW(), INTERVAL 4 DAY), 1, 'passed', 1, 'Seed stock'),
(14, 3, DATE_SUB(NOW(), INTERVAL 27 DAY), 1, 'passed', 1, 'Seed stock'),
(21, 3, DATE_SUB(NOW(), INTERVAL 14 DAY), 1, 'passed', 1, 'Seed stock'),
(21, 3, DATE_SUB(NOW(), INTERVAL 24 DAY), 1, 'passed', 1, 'Seed stock'),
(17, 3, DATE_SUB(NOW(), INTERVAL 6 DAY), 1, 'passed', 1, 'Seed stock'),
(18, 3, DATE_SUB(NOW(), INTERVAL 21 DAY), 1, 'passed', 1, 'Seed stock'),
(18, 3, DATE_SUB(NOW(), INTERVAL 7 DAY), 1, 'passed', 1, 'Seed stock'),
(21, 4, DATE_SUB(NOW(), INTERVAL 27 DAY), 1, 'passed', 1, 'Seed stock'),
(21, 4, DATE_SUB(NOW(), INTERVAL 3 DAY), 1, 'passed', 1, 'Seed stock'),
(21, 4, DATE_SUB(NOW(), INTERVAL 27 DAY), 1, 'passed', 1, 'Seed stock'),
(15, 4, DATE_SUB(NOW(), INTERVAL 30 DAY), 1, 'passed', 1, 'Seed stock'),
(15, 4, DATE_SUB(NOW(), INTERVAL 5 DAY), 1, 'passed', 1, 'Seed stock'),
(17, 4, DATE_SUB(NOW(), INTERVAL 3 DAY), 1, 'passed', 1, 'Seed stock'),
(19, 4, DATE_SUB(NOW(), INTERVAL 23 DAY), 1, 'passed', 1, 'Seed stock'),
(19, 4, DATE_SUB(NOW(), INTERVAL 7 DAY), 1, 'passed', 1, 'Seed stock'),
(18, 4, DATE_SUB(NOW(), INTERVAL 16 DAY), 1, 'passed', 1, 'Seed stock');
INSERT INTO blood_unit (bag_number, donation_id, bloodtype_id, collected_date, expiry_date, status) VALUES
('L1-200020-01', 20, 7, DATE_SUB(CURDATE(), INTERVAL 9 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 9 DAY), INTERVAL 35 DAY), 'available'),
('L1-200021-01', 21, 7, DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 14 DAY), INTERVAL 35 DAY), 'available'),
('L1-200022-01', 22, 7, DATE_SUB(CURDATE(), INTERVAL 31 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 31 DAY), INTERVAL 35 DAY), 'available'),
('L1-200023-01', 23, 7, DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 25 DAY), INTERVAL 35 DAY), 'available'),
('L1-200024-01', 24, 7, DATE_SUB(CURDATE(), INTERVAL 24 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 24 DAY), INTERVAL 35 DAY), 'available'),
('L1-200025-01', 25, 7, DATE_SUB(CURDATE(), INTERVAL 16 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 16 DAY), INTERVAL 35 DAY), 'available'),
('L1-200026-01', 26, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 2 DAY), INTERVAL 35 DAY), 'available'),
('L1-200027-01', 27, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 2 DAY), INTERVAL 35 DAY), 'available'),
('L1-200028-01', 28, 1, DATE_SUB(CURDATE(), INTERVAL 19 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 19 DAY), INTERVAL 35 DAY), 'available'),
('L1-200029-01', 29, 1, DATE_SUB(CURDATE(), INTERVAL 8 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 8 DAY), INTERVAL 35 DAY), 'available'),
('L1-200030-01', 30, 3, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 3 DAY), INTERVAL 35 DAY), 'available'),
('L1-200031-01', 31, 3, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 1 DAY), INTERVAL 35 DAY), 'available'),
('L1-200032-01', 32, 3, DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 30 DAY), INTERVAL 35 DAY), 'available'),
('L1-200033-01', 33, 8, DATE_SUB(CURDATE(), INTERVAL 21 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 21 DAY), INTERVAL 35 DAY), 'available'),
('L1-200034-01', 34, 5, DATE_SUB(CURDATE(), INTERVAL 21 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 21 DAY), INTERVAL 35 DAY), 'available'),
('L2-200035-01', 35, 7, DATE_SUB(CURDATE(), INTERVAL 28 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 28 DAY), INTERVAL 35 DAY), 'available'),
('L2-200036-01', 36, 7, DATE_SUB(CURDATE(), INTERVAL 28 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 28 DAY), INTERVAL 35 DAY), 'available'),
('L2-200037-01', 37, 7, DATE_SUB(CURDATE(), INTERVAL 13 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 13 DAY), INTERVAL 35 DAY), 'available'),
('L2-200038-01', 38, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 4 DAY), INTERVAL 35 DAY), 'available'),
('L2-200039-01', 39, 1, DATE_SUB(CURDATE(), INTERVAL 17 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 17 DAY), INTERVAL 35 DAY), 'available'),
('L2-200040-01', 40, 3, DATE_SUB(CURDATE(), INTERVAL 13 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 13 DAY), INTERVAL 35 DAY), 'available'),
('L2-200041-01', 41, 3, DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 25 DAY), INTERVAL 35 DAY), 'available'),
('L2-200042-01', 42, 2, DATE_SUB(CURDATE(), INTERVAL 28 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 28 DAY), INTERVAL 35 DAY), 'available'),
('L3-200043-01', 43, 7, DATE_SUB(CURDATE(), INTERVAL 10 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 10 DAY), INTERVAL 35 DAY), 'available'),
('L3-200044-01', 44, 7, DATE_SUB(CURDATE(), INTERVAL 4 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 4 DAY), INTERVAL 35 DAY), 'available'),
('L3-200045-01', 45, 7, DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 7 DAY), INTERVAL 35 DAY), 'available'),
('L3-200046-01', 46, 7, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 5 DAY), INTERVAL 35 DAY), 'available'),
('L3-200047-01', 47, 7, DATE_SUB(CURDATE(), INTERVAL 9 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 9 DAY), INTERVAL 35 DAY), 'available'),
('L3-200048-01', 48, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 3 DAY), INTERVAL 35 DAY), 'available'),
('L3-200049-01', 49, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 4 DAY), INTERVAL 35 DAY), 'available'),
('L3-200050-01', 50, 1, DATE_SUB(CURDATE(), INTERVAL 27 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 27 DAY), INTERVAL 35 DAY), 'available'),
('L3-200051-01', 51, 8, DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 14 DAY), INTERVAL 35 DAY), 'available'),
('L3-200052-01', 52, 8, DATE_SUB(CURDATE(), INTERVAL 24 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 24 DAY), INTERVAL 35 DAY), 'available'),
('L3-200053-01', 53, 4, DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 6 DAY), INTERVAL 35 DAY), 'available'),
('L3-200054-01', 54, 5, DATE_SUB(CURDATE(), INTERVAL 21 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 21 DAY), INTERVAL 35 DAY), 'available'),
('L3-200055-01', 55, 5, DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 7 DAY), INTERVAL 35 DAY), 'available'),
('L4-200056-01', 56, 8, DATE_SUB(CURDATE(), INTERVAL 27 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 27 DAY), INTERVAL 35 DAY), 'available'),
('L4-200057-01', 57, 8, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 3 DAY), INTERVAL 35 DAY), 'available'),
('L4-200058-01', 58, 8, DATE_SUB(CURDATE(), INTERVAL 27 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 27 DAY), INTERVAL 35 DAY), 'available'),
('L4-200059-01', 59, 2, DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 30 DAY), INTERVAL 35 DAY), 'available'),
('L4-200060-01', 60, 2, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 5 DAY), INTERVAL 35 DAY), 'available'),
('L4-200061-01', 61, 4, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 3 DAY), INTERVAL 35 DAY), 'available'),
('L4-200062-01', 62, 6, DATE_SUB(CURDATE(), INTERVAL 23 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 23 DAY), INTERVAL 35 DAY), 'available'),
('L4-200063-01', 63, 6, DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 7 DAY), INTERVAL 35 DAY), 'available'),
('L4-200064-01', 64, 5, DATE_SUB(CURDATE(), INTERVAL 16 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 16 DAY), INTERVAL 35 DAY), 'available');

-- CREDIT DATA: donor balances, lifetime totals, and donation reward history.
INSERT INTO credit_account (donor_id, credit_points, lifetime_points) VALUES
(1, 300, 300),
(2, 200, 200),
(3, 300, 300),
(4, 100, 100),
(5, 410, 410),
(6, 0, 0),
(7, 100, 100),
(8, 0, 0),
(9, 0, 0),
(10, 0, 0),
(11, 200, 200),
(12, 100, 100),
(13, 100, 100),
(14, 0, 0),
(15, 0, 0),
(16, 0, 0),
(17, 0, 0),
(18, 0, 0),
(19, 0, 0),
(20, 0, 0),
(21, 0, 0);
INSERT INTO credit_transaction (donor_id, points, reason, donation_id, created_at) VALUES
(1, 100, 'Donation reward', 1, DATE_SUB(NOW(), INTERVAL 300 DAY)),
(1, 100, 'Donation reward', 2, DATE_SUB(NOW(), INTERVAL 200 DAY)),
(1, 100, 'Donation reward', 3, DATE_SUB(NOW(), INTERVAL 100 DAY)),
(2, 100, 'Donation reward', 4, DATE_SUB(NOW(), INTERVAL 160 DAY)),
(2, 100, 'Donation reward', 5, DATE_SUB(NOW(), INTERVAL 70 DAY)),
(3, 100, 'Donation reward', 6, DATE_SUB(NOW(), INTERVAL 300 DAY)),
(3, 100, 'Donation reward', 7, DATE_SUB(NOW(), INTERVAL 190 DAY)),
(3, 100, 'Donation reward', 8, DATE_SUB(NOW(), INTERVAL 80 DAY)),
(4, 100, 'Donation reward', 9, DATE_SUB(NOW(), INTERVAL 120 DAY)),
(5, 100, 'Donation reward', 10, DATE_SUB(NOW(), INTERVAL 260 DAY)),
(5, 100, 'Donation reward', 11, DATE_SUB(NOW(), INTERVAL 170 DAY)),
(5, 100, 'Donation reward', 12, DATE_SUB(NOW(), INTERVAL 50 DAY)),
(5, 110, 'Donation reward', 13, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(7, 100, 'Donation reward', 15, DATE_SUB(NOW(), INTERVAL 95 DAY)),
(11, 100, 'Donation reward', 16, DATE_SUB(NOW(), INTERVAL 150 DAY)),
(11, 100, 'Donation reward', 17, DATE_SUB(NOW(), INTERVAL 30 DAY)),
(12, 100, 'Donation reward', 18, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(13, 100, 'Donation reward', 19, DATE_SUB(NOW(), INTERVAL 3 DAY));

-- DONATION DRIVES: event listings and donor sign-ups shown in the app.
INSERT INTO donation_drive (location_id, title, description, venue, drive_date, start_time, end_time, slots) VALUES
(1, 'Barangay Blood Drive, Caruncho', 'Bring a valid ID. Eat a light meal and drink water beforehand.', 'Caruncho Barangay Hall, Pasig City', DATE_ADD(CURDATE(), INTERVAL 3 DAY), '08:00', '15:00', 80),
(2, 'PUP Campus Donation Day', 'Open to students, staff and alumni. Free snacks after donating.', 'PUP Sta. Mesa Main Campus Gym', DATE_ADD(CURDATE(), INTERVAL 9 DAY), '09:00', '16:00', 120),
(3, 'Night Shift Heroes Drive', 'For night workers and BPO staff. Walk-ins welcome.', 'Marikina Sports Center', DATE_ADD(CURDATE(), INTERVAL 16 DAY), '19:00', '23:00', 60),
(4, 'Rare Type Registry Day', 'Calling O-, A-, B- and AB- donors to join our standby registry.', 'Taft Avenue Blood Bank Lobby', DATE_ADD(CURDATE(), INTERVAL 24 DAY), '10:00', '17:00', 40),
(1, 'Holiday Giving Drive', 'Give blood before the holidays, when demand peaks.', 'Pasig City Hall Atrium', DATE_ADD(CURDATE(), INTERVAL -6 DAY), '08:00', '14:00', 90),
(2, 'Community Wellness Fair', 'Blood donation plus free blood pressure checks.', 'Sta. Mesa Plaza', DATE_ADD(CURDATE(), INTERVAL -20 DAY), '09:00', '15:00', 70);
INSERT INTO drive_signup (drive_id, donor_id) VALUES (1, 1), (2, 1), (3, 3), (4, 4), (5, 1), (6, 3);

-- PUBLIC NEWS: articles shown on the homepage and news pages.
INSERT INTO news (title, summary, body, category, published_at, author_id) VALUES
('Who can donate blood?', 'Basic eligibility in plain language.', 'You can usually donate if you are 16 to 65 years old, weigh at least 50 kg, feel well, and have not donated in the last 3 months. Bring a valid ID. A short health screening and a finger-prick hemoglobin test happen before every donation.

If you are unsure, ask the staff. They decide on the day.', 'eligibility', DATE_SUB(NOW(), INTERVAL 1 DAY), 1),
('Before you donate: a simple checklist', 'Sleep, eat, drink water.', 'Sleep at least 6 hours. Eat a light meal and avoid fatty food. Drink water before and after. Skip heavy exercise for the rest of the day. Keep the bandage on for a few hours.', 'tips', DATE_SUB(NOW(), INTERVAL 5 DAY), 1),
('Why O-negative is always in demand', 'The universal red cell type is also the rarest.', 'O-negative red cells can be given to patients of any blood type, so hospitals reach for them in emergencies. Only a small share of people have this type, which means stocks run low quickly. If you are O-negative, a regular donation helps more than you might think.', 'news', DATE_SUB(NOW(), INTERVAL 9 DAY), 1),
('How long does donated blood last?', 'Red cells keep for about 35 days.', 'Whole blood is stored cold and expires after about 35 days. That is why steady donations matter: stock has to be replaced all the time. Fluidly marks bags that are close to their expiry so blood banks can release the oldest bag first.', 'news', DATE_SUB(NOW(), INTERVAL 13 DAY), 1),
('Myth check: giving blood does not make you weak', 'What actually happens in your body.', 'The body replaces the plasma within a day or two and red cells within a few weeks. Most donors feel normal after resting a little. Dizziness is uncommon and usually passes if you sit and drink water.', 'myths', DATE_SUB(NOW(), INTERVAL 17 DAY), 1);
SET FOREIGN_KEY_CHECKS = 1;
