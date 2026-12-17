CREATE TABLE rental_account (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(40) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    role VARCHAR(10) NOT NULL CHECK (role IN ('OWNER','MANAGER'))
);

CREATE TABLE rental_listing (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES rental_account,
    title VARCHAR(120) NOT NULL,
    kind VARCHAR(12) NOT NULL CHECK (kind IN ('ROOM','APARTMENT','HOUSE')),
    address VARCHAR(240) NOT NULL,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    rent BIGINT NOT NULL CHECK (rent > 0),
    area NUMERIC(9,2) NOT NULL CHECK (area > 0),
    phone VARCHAR(15) NOT NULL,
    description VARCHAR(3000) NOT NULL,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX rental_public ON rental_listing (updated_at DESC, id DESC) WHERE available;
CREATE INDEX rental_by_account ON rental_listing (account_id, updated_at DESC);

CREATE TABLE rental_photo (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES rental_listing ON DELETE CASCADE,
    jpeg BYTEA NOT NULL
);
CREATE INDEX rental_photo_listing ON rental_photo (listing_id, id);
