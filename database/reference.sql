-- Required lookup and blood bank records. Import after schema.sql and before
-- mock_data.sql. These rows power blood type choices, compatibility, tiers,
-- and the branch directory used by the fixture.
SET NAMES utf8mb4;
USE fluidly;

INSERT INTO blood_type (blood_group, rh_factor) VALUES ('A', '+'), ('A', '-'), ('B', '+'), ('B', '-'), ('AB', '+'), ('AB', '-'), ('O', '+'), ('O', '-');
INSERT INTO blood_compatibility (donor_type_id, recipient_type_id) VALUES (1, 1), (1, 5), (2, 1), (2, 2), (2, 5), (2, 6), (3, 3), (3, 5), (4, 3), (4, 4), (4, 5), (4, 6), (5, 5), (6, 5), (6, 6), (7, 1), (7, 3), (7, 5), (7, 7), (8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (8, 6), (8, 7), (8, 8);
INSERT INTO credit_tier (tier_name, min_points, bonus_pct) VALUES ('Bronze', 0, 0), ('Silver', 300, 10), ('Gold', 600, 25), ('Platinum', 1000, 50);
INSERT INTO credit_reward (name, description, points_cost, min_tier) VALUES
('Donor appreciation pin', 'A small thank-you pin from your blood bank.', 150, 'Bronze'),
('Healthy donor check-up', 'A basic wellness check arranged by your blood bank.', 300, 'Silver'),
('Reusable donor tote', 'A reusable tote bag as a thank-you for donating.', 350, 'Silver'),
('Donor T-shirt', 'A Fluidly donor shirt. Sizes are subject to availability.', 500, 'Silver'),
('Insulated water bottle', 'A reusable bottle for everyday hydration.', 650, 'Gold'),
('Wellness kit', 'A small wellness kit provided by your blood bank.', 800, 'Gold'),
('Donor appreciation certificate', 'A printed certificate recognizing your donor milestones.', 1000, 'Platinum');
INSERT INTO donation_location (location_name, address, city, contact_number, email, operating_hours, description) VALUES
('Sta. Mesa Branch', 'Sta. Mesa, Manila', 'Manila', '(02) 8555-0101', 'stamesa@fluidly.test', 'Mon-Sat, 8:00 AM - 5:00 PM', 'Mock blood bank branch used by the fixture.'),
('Navotas Branch', 'Navotas City', 'Navotas', '(02) 8555-0102', 'navotas@fluidly.test', 'Mon-Fri, 7:30 AM - 4:30 PM', 'Mock blood bank branch used by the fixture.'),
('Quezon City Branch', 'Quezon City', 'Quezon City', '(02) 8555-0103', 'quezoncity@fluidly.test', 'Mon-Sun, 24 hours', 'Mock blood bank branch used by the fixture.'),
('Makati Branch', 'Makati City', 'Makati', '(02) 8555-0104', 'makati@fluidly.test', 'Tue-Sun, 9:00 AM - 6:00 PM', 'Mock blood bank branch used by the fixture.');
