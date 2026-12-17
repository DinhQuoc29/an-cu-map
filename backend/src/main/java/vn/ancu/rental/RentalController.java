package vn.ancu.rental;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import vn.ancu.common.HanoiArea;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/rentals")
class RentalController {
    record Draft(
            @NotBlank @Size(max = 120) String title,
            @NotNull @Pattern(regexp = "ROOM|APARTMENT|HOUSE") String kind,
            @NotBlank @Size(max = 240) String address,
            @NotNull Double lat, @NotNull Double lng,
            @NotNull @Positive @Max(99999999999L) Long rent,
            @NotNull @Positive @Digits(integer = 6, fraction = 2) BigDecimal area,
            @NotNull @Pattern(regexp = "(0|\\+84)[0-9]{9,10}", message = "Số điện thoại không hợp lệ.") String phone,
            @NotNull @Size(max = 3000) String description,
            @NotNull @Size(max = 5) List<@NotNull Long> keepPhotos) {}

    record Listing(long id, String title, String kind, String address, double lat, double lng,
                   long rent, BigDecimal area, String phone, String description, boolean available,
                   Instant updatedAt, String displayName, String role, Long[] photos, boolean demo) {}

    record MapPoint(long id, double lat, double lng, long rent, boolean demo) {}

    private final JdbcClient db;
    private final RentalAccounts accounts;
    private final RentalAccess access;

    RentalController(JdbcClient db, RentalAccounts accounts, RentalAccess access) {
        this.db = db;
        this.accounts = accounts;
        this.access = access;
    }

    // Same ordering for the map index and the paginated list.
    private JdbcClient.StatementSpec filtered(String select, String suffix, boolean mine, boolean includeGenerated,
                                              String q, String kind, HttpServletRequest request) {
        if (q.length() > 120) throw new ResponseStatusException(BAD_REQUEST, "Bộ lọc không hợp lệ.");
        long owner = mine ? accounts.requireId(request) : 0;
        return db.sql(select + """
                WHERE ((?=0 AND l.available) OR l.account_id=?)
                  AND (? OR l.demo_key IS NULL)
                  AND (?='' OR l.kind=?)
                  AND strpos(lower(l.title || ' ' || l.address), lower(?)) > 0
                ORDER BY (l.demo_key IS NOT NULL), l.updated_at DESC, l.id DESC
                """ + suffix).params(owner, owner, includeGenerated, kind, kind, q.strip());
    }

    @GetMapping("/map")
    List<MapPoint> map(@RequestParam(defaultValue = "false") boolean mine,
                       @RequestParam(defaultValue = "true") boolean includeGenerated,
                       @RequestParam(defaultValue = "") String q,
                       @RequestParam(defaultValue = "") String kind, HttpServletRequest request) {
        return filtered("SELECT id,lat,lng,rent,(demo_key IS NOT NULL) AS demo FROM rental_listing l ",
                "", mine, includeGenerated, q, kind, request).query(MapPoint.class).list();
    }

    @GetMapping
    List<Listing> list(@RequestParam(defaultValue = "false") boolean mine,
                       @RequestParam(defaultValue = "true") boolean includeGenerated,
                       @RequestParam(defaultValue = "") String q,
                       @RequestParam(defaultValue = "") String kind,
                       @RequestParam(defaultValue = "0") int page, HttpServletRequest request) {
        if (page < 0) throw new ResponseStatusException(BAD_REQUEST, "Trang không hợp lệ.");
        return filtered("""
                SELECT l.*, COALESCE(l.demo_owner_name,a.display_name) AS display_name,
                  CASE WHEN l.demo_key IS NOT NULL THEN 'OWNER' ELSE a.role END AS role,
                  ARRAY(SELECT id FROM rental_photo WHERE listing_id=l.id ORDER BY id) AS photos
                FROM rental_listing l JOIN rental_account a ON a.id=l.account_id
                """, "LIMIT 31 OFFSET ?", mine, includeGenerated, q, kind, request).param(page * 30L)
                .query((rs, i) -> new Listing(rs.getLong("id"), rs.getString("title"), rs.getString("kind"),
                        rs.getString("address"), rs.getDouble("lat"), rs.getDouble("lng"), rs.getLong("rent"),
                        rs.getBigDecimal("area"), rs.getString("phone"), rs.getString("description"),
                        rs.getBoolean("available"), rs.getTimestamp("updated_at").toInstant(),
                        rs.getString("display_name"), rs.getString("role"), (Long[]) rs.getArray("photos").getArray(),
                        rs.getString("demo_key") != null))
                .list();
    }

    @GetMapping(value = "/photos/{id}", produces = MediaType.IMAGE_JPEG_VALUE)
    byte[] photo(@PathVariable long id, HttpServletRequest request) {
        var user = accounts.current(request);
        return db.sql("""
                SELECT jpeg FROM rental_photo p JOIN rental_listing l ON l.id=p.listing_id
                WHERE p.id=? AND (l.available OR l.account_id=?)
                """).params(id, user == null ? 0L : user.id()).query(byte[].class).optional()
                .orElseThrow(RentalController::missing);
    }

    @Transactional
    @PostMapping(value = {"", "/{id}"}, consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    long save(@PathVariable Optional<Long> id, @Valid @RequestPart("data") Draft data,
              @RequestPart(value = "photos", required = false) List<MultipartFile> photos,
              HttpServletRequest request) {
        long owner = accounts.requireId(request);
        access.limit("save:" + owner, 30);
        if (!HanoiArea.contains(data.lat(), data.lng())) {
            throw new ResponseStatusException(BAD_REQUEST, "Hãy chọn vị trí trong vùng bản đồ Hà Nội.");
        }
        if (photos == null) photos = List.of();
        if (data.keepPhotos().size() + photos.size() > 5) {
            throw new ResponseStatusException(BAD_REQUEST, "Mỗi tin được đăng tối đa 5 ảnh.");
        }
        String sql = id.isEmpty() ? """
                INSERT INTO rental_listing(title,kind,address,lat,lng,rent,area,phone,description,account_id)
                VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id
                """ : """
                UPDATE rental_listing SET title=?,kind=?,address=?,lat=?,lng=?,rent=?,area=?,phone=?,description=?,
                    updated_at=now() WHERE account_id=? AND id=? RETURNING id
                """;
        var statement = db.sql(sql).params(data.title().strip(), data.kind(), data.address().strip(),
                data.lat(), data.lng(), data.rent(), data.area(), data.phone(), data.description().strip(), owner);
        id.ifPresent(value -> statement.param(value));
        long listing = statement.query(Long.class).optional().orElseThrow(RentalController::missing);
        var existing = db.sql("SELECT id FROM rental_photo WHERE listing_id=?").param(listing).query(Long.class).list();
        if (!existing.containsAll(data.keepPhotos())) {
            throw new ResponseStatusException(CONFLICT, "Ảnh đã thay đổi. Vui lòng mở lại tin.");
        }
        for (Long photo : existing) {
            if (!data.keepPhotos().contains(photo)) db.sql("DELETE FROM rental_photo WHERE id=?").param(photo).update();
        }
        for (var photo : photos) {
            db.sql("INSERT INTO rental_photo(listing_id,jpeg) VALUES (?,?)")
                    .params(listing, RentalPhotos.jpeg(photo)).update();
        }
        return listing;
    }

    @PutMapping("/{id}/availability")
    void availability(@PathVariable long id, @RequestParam boolean available, HttpServletRequest request) {
        int changed = db.sql("UPDATE rental_listing SET available=?,updated_at=now() WHERE id=? AND account_id=?")
                .params(available, id, accounts.requireId(request)).update();
        if (changed == 0) throw missing();
    }

    @DeleteMapping("/{id}")
    void delete(@PathVariable long id, HttpServletRequest request) {
        if (db.sql("DELETE FROM rental_listing WHERE id=? AND account_id=?")
                .params(id, accounts.requireId(request)).update() == 0) throw missing();
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(NOT_FOUND, "Không tìm thấy tin hoặc ảnh.");
    }
}
