package vn.ancu.rental;

import org.springframework.jdbc.core.RowMapper;
import java.math.BigDecimal;
import java.time.Instant;

/** One projection for browsing, public detail and assistant recommendations. */
public final class RentalListings {
    private RentalListings() {}

    public record Listing(long id, String title, String kind, String address, double lat, double lng,
                   long rent, BigDecimal area, String phone, String description, boolean available,
                   Instant updatedAt, String displayName, String role, Long[] photos, boolean demo) {}

    public static final String LISTING_COLUMNS = """
                l.*, COALESCE(l.demo_owner_name,a.display_name) AS display_name,
                  CASE WHEN l.demo_key IS NOT NULL THEN 'OWNER' ELSE a.role END AS role,
                  ARRAY(SELECT id FROM rental_photo WHERE listing_id=l.id ORDER BY id) AS photos
                FROM rental_listing l JOIN rental_account a ON a.id=l.account_id
                """;
    public static final String LISTING_SQL = "SELECT " + LISTING_COLUMNS;
    public static final RowMapper<Listing> LISTING_ROW =
                (rs, i) -> new Listing(rs.getLong("id"), rs.getString("title"), rs.getString("kind"),
                        rs.getString("address"), rs.getDouble("lat"), rs.getDouble("lng"), rs.getLong("rent"),
                        rs.getBigDecimal("area"), rs.getString("phone"), rs.getString("description"),
                        rs.getBoolean("available"), rs.getTimestamp("updated_at").toInstant(),
                        rs.getString("display_name"), rs.getString("role"), (Long[]) rs.getArray("photos").getArray(),
                        rs.getString("demo_key") != null);
}
