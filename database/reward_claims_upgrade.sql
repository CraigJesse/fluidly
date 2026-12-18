-- Add donor reward claims to an existing Fluidly database without dropping data.
-- Run once after the base schema has been imported.
USE fluidly;

CREATE TABLE IF NOT EXISTS credit_reward (
  reward_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(300) NOT NULL,
  points_cost INT UNSIGNED NOT NULL,
  min_tier VARCHAR(20) NOT NULL DEFAULT 'Bronze',
  active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (reward_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reward_claim (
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

INSERT INTO credit_reward (name, description, points_cost, min_tier)
SELECT 'Donor appreciation pin', 'A small thank-you pin from your blood bank.', 150, 'Bronze'
WHERE NOT EXISTS (SELECT 1 FROM credit_reward WHERE name = 'Donor appreciation pin');
INSERT INTO credit_reward (name, description, points_cost, min_tier)
SELECT 'Healthy donor check-up', 'A basic wellness check arranged by your blood bank.', 300, 'Silver'
WHERE NOT EXISTS (SELECT 1 FROM credit_reward WHERE name = 'Healthy donor check-up');
INSERT INTO credit_reward (name, description, points_cost, min_tier)
SELECT 'Reusable donor tote', 'A reusable tote bag as a thank-you for donating.', 350, 'Silver'
WHERE NOT EXISTS (SELECT 1 FROM credit_reward WHERE name = 'Reusable donor tote');
INSERT INTO credit_reward (name, description, points_cost, min_tier)
SELECT 'Donor T-shirt', 'A Fluidly donor shirt. Sizes are subject to availability.', 500, 'Silver'
WHERE NOT EXISTS (SELECT 1 FROM credit_reward WHERE name = 'Donor T-shirt');
INSERT INTO credit_reward (name, description, points_cost, min_tier)
SELECT 'Insulated water bottle', 'A reusable bottle for everyday hydration.', 650, 'Gold'
WHERE NOT EXISTS (SELECT 1 FROM credit_reward WHERE name = 'Insulated water bottle');
INSERT INTO credit_reward (name, description, points_cost, min_tier)
SELECT 'Wellness kit', 'A small wellness kit provided by your blood bank.', 800, 'Gold'
WHERE NOT EXISTS (SELECT 1 FROM credit_reward WHERE name = 'Wellness kit');
INSERT INTO credit_reward (name, description, points_cost, min_tier)
SELECT 'Donor appreciation certificate', 'A printed certificate recognizing your donor milestones.', 1000, 'Platinum'
WHERE NOT EXISTS (SELECT 1 FROM credit_reward WHERE name = 'Donor appreciation certificate');
