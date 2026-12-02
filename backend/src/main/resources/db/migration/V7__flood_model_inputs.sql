CREATE TABLE flood_terrain_grid (
    lat_index SMALLINT NOT NULL CHECK (lat_index BETWEEN 2085 AND 2139),
    lng_index SMALLINT NOT NULL CHECK (lng_index BETWEEN 10528 AND 10604),
    local_median_m DOUBLE PRECISION NOT NULL,
    surrounding_median_m DOUBLE PRECISION NOT NULL,
    imported_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (lat_index, lng_index)
);

CREATE TABLE flood_rain_grid (
    row_index SMALLINT NOT NULL CHECK (row_index BETWEEN 0 AND 5),
    col_index SMALLINT NOT NULL CHECK (col_index BETWEEN 0 AND 7),
    past_24h_mm DOUBLE PRECISION NOT NULL CHECK (past_24h_mm >= 0),
    forecast_6h_mm DOUBLE PRECISION NOT NULL CHECK (forecast_6h_mm >= 0),
    forecast_peak_1h_mm DOUBLE PRECISION NOT NULL CHECK (forecast_peak_1h_mm >= 0),
    window_start TIMESTAMPTZ NOT NULL,
    fetched_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (row_index, col_index)
);
