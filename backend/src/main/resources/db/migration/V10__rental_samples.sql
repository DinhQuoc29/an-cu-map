-- Populated only by the optional local seed script. Public writes never set this key.
ALTER TABLE rental_listing ADD COLUMN demo_key VARCHAR(40) UNIQUE;
ALTER TABLE rental_listing ADD CONSTRAINT rental_demo_no_contact
    CHECK (demo_key IS NULL OR phone = '');
