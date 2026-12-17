-- Run ONCE on an existing database. Old hashes cannot be reversed,
-- so every existing account's password becomes password123.
USE fluidly;
ALTER TABLE users CHANGE password_hash password VARCHAR(255) NOT NULL;
UPDATE users SET password = 'password123';
