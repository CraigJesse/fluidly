-- =====================================================================
-- Fluidly — Blood Donation Tracking System (DBA Finals, Group 10)
-- Schema follows the FINAL REVISION ERD, plus the tables the system
-- features need (accounts, credits, drives, news, messages, status log).
-- Works on MySQL 8+ and MariaDB 10.5+.
-- =====================================================================
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS fluidly CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fluidly;

SET FOREIGN_KEY_CHECKS = 0;
DROP VIEW  IF EXISTS v_available_stock;
DROP TABLE IF EXISTS request_message, request_status_log, blood_release, request_form, user_session,
                     reward_claim, credit_reward, credit_transaction, credit_account, drive_signup, donation_drive, news,
                     blood_unit, donation, patient, donor, users, donation_location,
                     blood_compatibility, credit_tier, blood_type;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- reference data ------------------------------------------
-- ERD entity: BloodType
CREATE TABLE blood_type (
  bloodtype_id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  blood_group  ENUM('A', 'B', 'AB', 'O') NOT NULL,
  rh_factor    ENUM('+', '-')          NOT NULL,
  label        VARCHAR(3) AS (CONCAT(blood_group, rh_factor)) STORED,
  PRIMARY KEY (bloodtype_id),
  UNIQUE KEY uq_blood_type (blood_group, rh_factor)
) ENGINE=InnoDB;

-- one row = "red cells of donor_type can be given to recipient_type"
CREATE TABLE blood_compatibility (
  donor_type_id     TINYINT UNSIGNED NOT NULL,
  recipient_type_id TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (donor_type_id, recipient_type_id),
  FOREIGN KEY (donor_type_id)     REFERENCES blood_type (bloodtype_id),
  FOREIGN KEY (recipient_type_id) REFERENCES blood_type (bloodtype_id)
) ENGINE=InnoDB;

CREATE TABLE credit_tier (
  tier_id    TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tier_name  VARCHAR(20) NOT NULL,
  min_points INT UNSIGNED NOT NULL,          -- lifetime points needed
  bonus_pct  TINYINT UNSIGNED NOT NULL DEFAULT 0,  -- extra credits on each donation
  PRIMARY KEY (tier_id),
  UNIQUE KEY uq_tier_min (min_points)
) ENGINE=InnoDB;

-- ---------- blood banks / donation locations -------------------------
-- ERD entity: Donation_Location
CREATE TABLE donation_location (
  location_id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  location_name   VARCHAR(120) NOT NULL,
  address         VARCHAR(255) NOT NULL,
  city            VARCHAR(80)  NOT NULL,
  contact_number  VARCHAR(30)  NULL,
  email           VARCHAR(120) NULL,
  operating_hours VARCHAR(120) NULL,
  description     VARCHAR(500) NULL,
  PRIMARY KEY (location_id)
) ENGINE=InnoDB;

-- ---------- accounts and people --------------------------------------
-- one login per person; admins are tied to exactly one blood bank (1:1)
CREATE TABLE users (
  user_id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(120) NOT NULL,
  password      VARCHAR(255) NOT NULL,
  is_admin      TINYINT(1) NOT NULL DEFAULT 0,
  location_id   INT UNSIGNED NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_user_email (email),
  UNIQUE KEY uq_admin_location (location_id),
  FOREIGN KEY (location_id) REFERENCES donation_location (location_id),
  CHECK (is_admin = 1 OR location_id IS NULL)
) ENGINE=InnoDB;

-- user_id is NULL for walk-in donors registered by a blood bank
-- ERD entity: Donor; user_id and illness_history support application signup.
CREATE TABLE donor (
  donor_id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id        INT UNSIGNED NULL,
  name           VARCHAR(120) NOT NULL,
  birthday       DATE NOT NULL,
  sex            ENUM('Male', 'Female') NOT NULL,
  address        VARCHAR(255) NULL,
  bloodtype_id   TINYINT UNSIGNED NOT NULL,
  contact_number VARCHAR(30) NULL,
  email          VARCHAR(120) NULL,
  illness_history TEXT NULL,
  registered_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (donor_id),
  UNIQUE KEY uq_donor_user (user_id),
  KEY ix_donor_name (name),
  KEY ix_donor_email (email),
  FOREIGN KEY (user_id)      REFERENCES users (user_id),
  FOREIGN KEY (bloodtype_id) REFERENCES blood_type (bloodtype_id)
) ENGINE=InnoDB;

-- ERD entity: Patient/Requester; user_id links the application login.
CREATE TABLE patient (
  patient_id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id        INT UNSIGNED NOT NULL,
  name           VARCHAR(120) NOT NULL,
  birthday       DATE NOT NULL,
  sex            ENUM('Male', 'Female') NOT NULL,
  email          VARCHAR(120) NULL,
  bloodtype_id   TINYINT UNSIGNED NOT NULL,
  contact_number VARCHAR(30) NULL,
  illness_history TEXT NULL,
  address        VARCHAR(255) NULL,
  PRIMARY KEY (patient_id),
  UNIQUE KEY uq_patient_user (user_id),
  FOREIGN KEY (user_id)      REFERENCES users (user_id),
  FOREIGN KEY (bloodtype_id) REFERENCES blood_type (bloodtype_id)
) ENGINE=InnoDB;

-- ---------- donations and inventory ----------------------------------
-- ERD entity: Donation; location_id records the blood bank that collected it.
CREATE TABLE donation (
  donation_id   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  donor_id      INT UNSIGNED NOT NULL,
  location_id   INT UNSIGNED NOT NULL,
  donation_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  units_donated TINYINT UNSIGNED NOT NULL DEFAULT 1,
  test_result   ENUM('passed', 'failed') NOT NULL,   -- chemistry test result
  recorded_by   INT UNSIGNED NULL,
  notes         VARCHAR(255) NULL,
  PRIMARY KEY (donation_id),
  KEY ix_donation_donor (donor_id, donation_date),
  KEY ix_donation_location (location_id, donation_date),
  FOREIGN KEY (donor_id)    REFERENCES donor (donor_id),
  FOREIGN KEY (location_id) REFERENCES donation_location (location_id),
  FOREIGN KEY (recorded_by) REFERENCES users (user_id),
  CHECK (units_donated BETWEEN 1 AND 2)
) ENGINE=InnoDB;

-- ERD entity: Blood_Unit; bag_number is the ERD primary key.
CREATE TABLE blood_unit (
  bag_number     VARCHAR(30) NOT NULL,
  donation_id    INT UNSIGNED NOT NULL,
  bloodtype_id   TINYINT UNSIGNED NOT NULL,
  collected_date DATE NOT NULL,
  expiry_date    DATE NOT NULL,
  status         ENUM('available', 'reserved', 'released', 'expired', 'discarded') NOT NULL DEFAULT 'available',
  PRIMARY KEY (bag_number),
  KEY ix_unit_stock (status, bloodtype_id, expiry_date),
  FOREIGN KEY (donation_id)  REFERENCES donation (donation_id),
  FOREIGN KEY (bloodtype_id) REFERENCES blood_type (bloodtype_id),
  CHECK (expiry_date > collected_date)
) ENGINE=InnoDB;

-- ---------- credits ---------------------------------------------------
-- ERD entity: Credit_Account; lifetime_points supports tier progression.
CREATE TABLE credit_account (
  donor_id        INT UNSIGNED NOT NULL,
  credit_points   INT UNSIGNED NOT NULL DEFAULT 0,   -- spendable balance
  lifetime_points INT UNSIGNED NOT NULL DEFAULT 0,   -- decides the tier
  PRIMARY KEY (donor_id),
  FOREIGN KEY (donor_id) REFERENCES donor (donor_id)
) ENGINE=InnoDB;

CREATE TABLE credit_transaction (
  txn_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  donor_id    INT UNSIGNED NOT NULL,
  points      INT NOT NULL,                          -- + earned, - spent
  reason      VARCHAR(160) NOT NULL,
  donation_id INT UNSIGNED NULL,
  request_id  INT UNSIGNED NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (txn_id),
  KEY ix_txn_donor (donor_id, created_at),
  FOREIGN KEY (donor_id)    REFERENCES donor (donor_id),
  FOREIGN KEY (donation_id) REFERENCES donation (donation_id)
) ENGINE=InnoDB;

CREATE TABLE credit_reward (
  reward_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(300) NOT NULL,
  points_cost INT UNSIGNED NOT NULL,
  min_tier VARCHAR(20) NOT NULL DEFAULT 'Bronze',
  active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (reward_id)
) ENGINE=InnoDB;

CREATE TABLE reward_claim (
  claim_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  donor_id INT UNSIGNED NOT NULL,
  reward_id INT UNSIGNED NOT NULL,
  location_id INT UNSIGNED NOT NULL,
  points_spent INT UNSIGNED NOT NULL,
  claim_code CHAR(10) NOT NULL,
  status ENUM('open', 'fulfilled', 'cancelled', 'expired') NOT NULL DEFAULT 'open',
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  resolved_by INT UNSIGNED NULL,
  PRIMARY KEY (claim_id),
  UNIQUE KEY uq_reward_claim_code (claim_code),
  KEY ix_reward_claim_open (status, expires_at),
  KEY ix_reward_claim_donor (donor_id, created_at),
  FOREIGN KEY (donor_id) REFERENCES donor (donor_id),
  FOREIGN KEY (reward_id) REFERENCES credit_reward (reward_id),
  FOREIGN KEY (location_id) REFERENCES donation_location (location_id),
  FOREIGN KEY (resolved_by) REFERENCES users (user_id)
) ENGINE=InnoDB;

-- ---------- blood requests -------------------------------------------
-- a request is filed by a patient/requester OR by a donor (exactly one)
-- ERD entity: Request_Form; exactly one of patient_id and donor_id is set.
CREATE TABLE request_form (
  request_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  patient_id      INT UNSIGNED NULL,
  donor_id        INT UNSIGNED NULL,
  bloodtype_id    TINYINT UNSIGNED NOT NULL,
  location_id     INT UNSIGNED NOT NULL,
  request_date    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  units_needed    TINYINT UNSIGNED NOT NULL,
  status          ENUM('pending', 'unavailable', 'approved', 'rejected', 'fulfilled', 'cancelled') NOT NULL DEFAULT 'pending',
  payment_method  ENUM('individual', 'organization', 'credits') NOT NULL DEFAULT 'individual',
  organization_name VARCHAR(120) NULL,
  credits_charged INT UNSIGNED NOT NULL DEFAULT 0,
  payment_status  ENUM('unpaid', 'paid', 'refunded') NOT NULL DEFAULT 'unpaid',
  notes           VARCHAR(500) NULL,
  admin_note      VARCHAR(500) NULL,
  reviewed_by     INT UNSIGNED NULL,
  reviewed_at     DATETIME NULL,
  PRIMARY KEY (request_id),
  KEY ix_request_location (location_id, status),
  KEY ix_request_patient (patient_id),
  KEY ix_request_donor (donor_id),
  FOREIGN KEY (patient_id)   REFERENCES patient (patient_id),
  FOREIGN KEY (donor_id)     REFERENCES donor (donor_id),
  FOREIGN KEY (bloodtype_id) REFERENCES blood_type (bloodtype_id),
  FOREIGN KEY (location_id)  REFERENCES donation_location (location_id),
  FOREIGN KEY (reviewed_by)  REFERENCES users (user_id),
  CHECK ((patient_id IS NULL) <> (donor_id IS NULL)),
  CHECK (units_needed BETWEEN 1 AND 10)
) ENGINE=InnoDB;

-- a bag is reserved when its request is approved (released_date NULL)
-- and released when it is handed over
-- ERD entity: Blood_Release; one bag can be assigned to at most one request.
CREATE TABLE blood_release (
  entry_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id    INT UNSIGNED NOT NULL,
  bag_number    VARCHAR(30) NOT NULL,
  reserved_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  released_date DATETIME NULL,
  PRIMARY KEY (entry_id),
  UNIQUE KEY uq_release_bag (bag_number),
  FOREIGN KEY (request_id) REFERENCES request_form (request_id),
  FOREIGN KEY (bag_number) REFERENCES blood_unit (bag_number)
) ENGINE=InnoDB;

-- tracking system: every status change of a request
CREATE TABLE request_status_log (
  log_id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id INT UNSIGNED NOT NULL,
  status     VARCHAR(20) NOT NULL,
  note       VARCHAR(500) NULL,
  changed_by INT UNSIGNED NULL,
  changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  KEY ix_log_request (request_id, changed_at),
  FOREIGN KEY (request_id) REFERENCES request_form (request_id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users (user_id)
) ENGINE=InnoDB;

-- communication channel between a requester and the blood bank
CREATE TABLE request_message (
  message_id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id     INT UNSIGNED NOT NULL,
  sender_user_id INT UNSIGNED NOT NULL,
  sender_role    ENUM('requester', 'admin') NOT NULL,
  body           VARCHAR(1000) NOT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id),
  KEY ix_msg_request (request_id, created_at),
  FOREIGN KEY (request_id)     REFERENCES request_form (request_id) ON DELETE CASCADE,
  FOREIGN KEY (sender_user_id) REFERENCES users (user_id)
) ENGINE=InnoDB;

-- ---------- home page content ----------------------------------------
CREATE TABLE donation_drive (
  drive_id    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  location_id INT UNSIGNED NOT NULL,
  title       VARCHAR(140) NOT NULL,
  description VARCHAR(500) NULL,
  venue       VARCHAR(200) NOT NULL,
  drive_date  DATE NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  slots       SMALLINT UNSIGNED NULL,
  PRIMARY KEY (drive_id),
  KEY ix_drive_date (drive_date),
  FOREIGN KEY (location_id) REFERENCES donation_location (location_id)
) ENGINE=InnoDB;

CREATE TABLE drive_signup (
  drive_id  INT UNSIGNED NOT NULL,
  donor_id  INT UNSIGNED NOT NULL,
  signed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (drive_id, donor_id),
  FOREIGN KEY (drive_id) REFERENCES donation_drive (drive_id) ON DELETE CASCADE,
  FOREIGN KEY (donor_id) REFERENCES donor (donor_id)
) ENGINE=InnoDB;

CREATE TABLE news (
  news_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title        VARCHAR(160) NOT NULL,
  summary      VARCHAR(300) NOT NULL,
  body         TEXT NOT NULL,
  category     VARCHAR(30) NOT NULL DEFAULT 'news',
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  author_id    INT UNSIGNED NULL,
  PRIMARY KEY (news_id),
  KEY ix_news_date (published_at),
  FOREIGN KEY (author_id) REFERENCES users (user_id)
) ENGINE=InnoDB;

-- ---------- views -----------------------------------------------------
-- usable stock: available, not past expiry
CREATE VIEW v_available_stock AS
SELECT d.location_id, u.bloodtype_id, COUNT(*) AS units
FROM blood_unit u
JOIN donation d ON d.donation_id = u.donation_id
WHERE u.status = 'available' AND u.expiry_date >= CURDATE()
GROUP BY d.location_id, u.bloodtype_id;
