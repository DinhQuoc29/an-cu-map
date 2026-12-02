package vn.ancu.flood.model;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static vn.ancu.flood.model.FloodModelAssessment.Rain;
import static vn.ancu.flood.model.FloodModelAssessment.Terrain;

@Repository
class FloodModelStore {
    private static final Duration RAIN_TTL = Duration.ofMinutes(90);
    private final JdbcTemplate jdbc;

    FloodModelStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    Terrain terrain(FloodGrid.Cell cell) {
        return jdbc.query("""
                SELECT local_median_m, surrounding_median_m, imported_at FROM flood_terrain_grid
                WHERE lat_index = ? AND lng_index = ?
                """, (rs, row) -> {
            double local = rs.getDouble(1);
            double surrounding = rs.getDouble(2);
            return new Terrain(local, surrounding, round(Math.max(0, surrounding - local)), rs.getTimestamp(3).toInstant());
        }, cell.row(), cell.col()).stream().findFirst().orElse(null);
    }

    Rain rain(FloodGrid.Cell cell, Instant now) {
        return jdbc.query("""
                SELECT past_24h_mm, forecast_6h_mm, forecast_peak_1h_mm, window_start, fetched_at
                FROM flood_rain_grid WHERE row_index = ? AND col_index = ? AND fetched_at > ?
                """, (rs, row) -> {
            Instant fetchedAt = rs.getTimestamp(5).toInstant();
            return new Rain(rs.getDouble(1), rs.getDouble(2), rs.getDouble(3), rs.getTimestamp(4).toInstant(),
                    fetchedAt, fetchedAt.plus(RAIN_TTL));
        }, cell.row(), cell.col(), Timestamp.from(now.minus(RAIN_TTL))).stream().findFirst().orElse(null);
    }

    Instant lastRainRefresh() {
        Timestamp latest = jdbc.queryForObject("SELECT max(fetched_at) FROM flood_rain_grid", Timestamp.class);
        return latest == null ? Instant.EPOCH : latest.toInstant();
    }

    @Transactional
    public void saveRain(List<RainCell> cells, Instant windowStart, Instant fetchedAt) {
        jdbc.batchUpdate("""
                INSERT INTO flood_rain_grid (row_index, col_index, past_24h_mm, forecast_6h_mm,
                    forecast_peak_1h_mm, window_start, fetched_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (row_index, col_index) DO UPDATE SET
                    past_24h_mm = EXCLUDED.past_24h_mm, forecast_6h_mm = EXCLUDED.forecast_6h_mm,
                    forecast_peak_1h_mm = EXCLUDED.forecast_peak_1h_mm, window_start = EXCLUDED.window_start,
                    fetched_at = EXCLUDED.fetched_at
                WHERE flood_rain_grid.fetched_at < EXCLUDED.fetched_at
                """, cells, cells.size(), (ps, entry) -> {
            ps.setInt(1, entry.cell.row());
            ps.setInt(2, entry.cell.col());
            ps.setDouble(3, entry.estimate.past24hMm());
            ps.setDouble(4, entry.estimate.forecast6hMm());
            ps.setDouble(5, entry.estimate.forecastPeak1hMm());
            ps.setTimestamp(6, Timestamp.from(windowStart));
            ps.setTimestamp(7, Timestamp.from(fetchedAt));
        });
    }

    CommunitySignal activeVerified(double lat, double lng, double radiusM) {
        return jdbc.queryForObject("""
                SELECT count(*), min(expires_at) FROM flood_report
                WHERE status = 'VERIFIED' AND author_digest IS NOT NULL AND expires_at > CURRENT_TIMESTAMP
                  AND ST_DWithin(geom, ST_MakePoint(?, ?)::geography, ?)
                """, (rs, row) -> {
            Timestamp expires = rs.getTimestamp(2);
            return new CommunitySignal(rs.getInt(1), expires == null ? null : expires.toInstant());
        }, lng, lat, radiusM);
    }

    static double round(double value) {
        return Math.round(value * 10) / 10.0;
    }

    record RainCell(FloodGrid.Cell cell, RainForecastClient.Estimate estimate) {}
    record CommunitySignal(int count, Instant earliestExpiry) {}
}
