package vn.ancu.flood;

import org.springframework.http.HttpStatus;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class CommunityFloodService {
    private static final String FIELDS = """
            id, ST_Y(geom::geometry) AS lat, ST_X(geom::geometry) AS lng,
            severity, depth_cm, created_at, expires_at, confirm_count, status, author_digest
            """;
    private static final String ACTIVE = "author_digest IS NOT NULL AND expires_at > CURRENT_TIMESTAMP AND status IN ('PENDING', 'VERIFIED')";
    private static final int REQUIRED_CONFIRMATIONS = 2;
    private final JdbcTemplate jdbc;

    public CommunityFloodService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<CommunityFloodReport> nearby(double lat, double lng, UUID visitor) {
        return jdbc.query("SELECT " + FIELDS + """
                , EXISTS (SELECT 1 FROM flood_report_confirmation vote
                    WHERE vote.report_id = flood_report.id AND vote.voter_digest = ?) AS voted
                FROM flood_report WHERE
                """ + ACTIVE + """
                 AND ST_DWithin(geom, ST_MakePoint(?, ?)::geography, 500)
                ORDER BY created_at DESC, id DESC LIMIT 40
                """, mapper(visitor, true), digest(visitor), lng, lat);
    }

    public CommunityFloodReport create(double lat, double lng, int severity, Integer depthCm, UUID visitor) {
        return jdbc.queryForObject("""
                INSERT INTO flood_report (geom, severity, depth_cm, author_digest)
                VALUES (ST_MakePoint(?, ?)::geography, ?, ?, ?) RETURNING
                """ + FIELDS, mapper(visitor, false), roundCoordinate(lng), roundCoordinate(lat),
                severity, depthCm, digest(visitor));
    }

    @Transactional
    public CommunityFloodReport confirm(long id, UUID visitor) {
        var candidates = jdbc.query("SELECT " + FIELDS + " FROM flood_report WHERE id = ? AND " + ACTIVE + " FOR UPDATE",
                mapper(visitor, false), id);
        if (candidates.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Báo cáo đã hết hạn hoặc không tồn tại.");
        }
        var report = candidates.getFirst();
        if (!report.canConfirm()) {
            return report;
        }
        int inserted = jdbc.update("""
                INSERT INTO flood_report_confirmation (report_id, voter_digest)
                VALUES (?, ?) ON CONFLICT DO NOTHING
                """, id, digest(visitor));
        if (inserted == 0) {
            return confirmedView(report);
        }
        try {
            return jdbc.queryForObject("""
                    UPDATE flood_report SET confirm_count = confirm_count + 1,
                        status = CASE WHEN confirm_count + 1 >= ? THEN 'VERIFIED' ELSE status END
                    WHERE id = ? AND expires_at > clock_timestamp() RETURNING
                    """ + FIELDS, mapper(null, false), REQUIRED_CONFIRMATIONS, id);
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Báo cáo đã hết hạn.");
        }
    }

    @Transactional
    @Scheduled(fixedDelay = 60_000)
    public void expire() {
        jdbc.update("UPDATE flood_report SET status = 'EXPIRED', author_digest = NULL WHERE status IN ('PENDING', 'VERIFIED') AND expires_at <= CURRENT_TIMESTAMP");
        jdbc.update("DELETE FROM flood_report_confirmation WHERE report_id IN (SELECT id FROM flood_report WHERE status = 'EXPIRED')");
    }

    private RowMapper<CommunityFloodReport> mapper(UUID visitor, boolean hasVoteColumn) {
        String digest = digest(visitor);
        return (rs, row) -> new CommunityFloodReport(rs.getLong("id"), rs.getDouble("lat"), rs.getDouble("lng"),
                rs.getInt("severity"), rs.getObject("depth_cm", Integer.class),
                rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("expires_at").toInstant(),
                rs.getInt("confirm_count"), rs.getString("status"),
                digest != null && !digest.equals(rs.getString("author_digest"))
                        && (!hasVoteColumn || !rs.getBoolean("voted")));
    }

    private static CommunityFloodReport confirmedView(CommunityFloodReport report) {
        return new CommunityFloodReport(report.id(), report.lat(), report.lng(), report.severity(), report.depthCm(),
                report.createdAt(), report.expiresAt(), report.confirmCount(), report.status(), false);
    }

    private static double roundCoordinate(double coordinate) {
        return Math.round(coordinate * 10_000) / 10_000.0;
    }

    private static String digest(UUID visitor) {
        if (visitor == null) return null;
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(visitor.toString().getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
