ALTER TABLE flood_report ADD COLUMN author_digest VARCHAR(64);
ALTER TABLE flood_report ADD COLUMN depth_cm SMALLINT CHECK (depth_cm BETWEEN 1 AND 300);

CREATE TABLE flood_report_confirmation (
    report_id BIGINT NOT NULL REFERENCES flood_report(id) ON DELETE CASCADE,
    voter_digest VARCHAR(64) NOT NULL,
    PRIMARY KEY (report_id, voter_digest)
);
