package vn.ancu;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import vn.ancu.amenity.AmenityService;
import vn.ancu.flood.CommunityFloodService;
import vn.ancu.flood.FloodService;
import vn.ancu.flood.model.FloodModelAssessment.Availability;
import java.util.UUID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Smoke test: khởi động Spring context với PostGIS thật (Testcontainers).
 * Cần Docker chạy.
 */
@SpringBootTest(properties = "flood.rain.enabled=false")
@Testcontainers
class AnCuApplicationTests {
    @Autowired JdbcTemplate jdbc;
    @Autowired FloodService floodService;
    @Autowired CommunityFloodService communityFlood;
    @Autowired AmenityService amenities;
    @Autowired org.springframework.cache.CacheManager cacheManager;
    @Autowired vn.ancu.airquality.OpenMeteoClient airClient;

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(
            DockerImageName.parse("postgis/postgis:16-3.4-alpine")
                    .asCompatibleSubstituteFor("postgres")
    )
            .withDatabaseName("ancu_test")
            .withUsername("ancu")
            .withPassword("test");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        // Tắt Valhalla/external calls trong test
        registry.add("valhalla.url", () -> "http://localhost:9999");
        registry.add("openaq.api-key", () -> "test-key");
    }

    @Test
    void contextLoads() {
        // Nếu test này pass, Spring context khởi động thành công với Flyway + PostGIS
    }

    @Test
    void annualAirQualityCacheSupportsReactiveResults() {
        var cache = cacheManager.getCache("airQualityCache");
        var expected = new vn.ancu.airquality.AirQualityResponseDto(
                new vn.ancu.common.DataField<>(25.0, "µg/m³", vn.ancu.common.SourceType.MODELED,
                        "Test", null, java.time.Instant.now()), null);
        cache.put("21.0:105.8", expected);
        assertThat(airClient.fetchAvgPm25(21.0, 105.8).block()).isEqualTo(expected);
        cache.clear();
    }

    @Test
    @Transactional
    void onlyReviewedRealUnexpiredHistoricalEvidenceIsPublished() {
        String insert = """
                INSERT INTO flood_point (geom, source_type, source_name, source_url, event_date,
                  location_label, location_precision_m, is_demo, reviewed, expires_at)
                VALUES (ST_MakePoint(105.85,21.03)::geography, 'HISTORICAL', 'Test', ?,
                  '2024-08-13', ?, 100, ?, ?, ?)
                """;
        jdbc.update(insert, "https://example.com/demo", "Demo", true, true, null);
        jdbc.update(insert, "https://example.com/pending", "Pending", false, false, null);
        jdbc.update(insert, "https://example.com/", "Homepage only", false, true, null);
        jdbc.update(insert, "https://example.com/expired", "Expired", false, true, java.sql.Timestamp.valueOf("2020-01-01 00:00:00"));
        jdbc.update(insert, "https://example.com/article", "Sourced intersection", false, true, null);
        var response = floodService.calcRisk(21.03, 105.85);
        assertThat(response.riskScore()).isNull();
        assertThat(response.evidence()).hasSize(1);
        assertThat(response.evidence().getFirst().locationLabel()).isEqualTo("Sourced intersection");
    }

    @Test
    @Transactional
    void floodAssessmentUsesFreshRainAndCountsDistinctReviewedEventDates() {
        jdbc.update("INSERT INTO flood_terrain_grid (lat_index,lng_index,local_median_m,surrounding_median_m) VALUES (2103,10585,8,9)");
        jdbc.update("""
                INSERT INTO flood_rain_grid (row_index,col_index,past_24h_mm,forecast_6h_mm,forecast_peak_1h_mm,window_start,fetched_at)
                VALUES (1,5,5,10,4,date_trunc('hour', CURRENT_TIMESTAMP),CURRENT_TIMESTAMP)
                """);
        jdbc.update("""
                INSERT INTO flood_point (geom,source_type,source_name,source_url,event_date,
                    location_label,location_precision_m,is_demo,reviewed)
                SELECT ST_MakePoint(105.85,21.03)::geography, 'HISTORICAL', 'Test',
                    'https://example.com/event-' || id, DATE '2024-08-13', 'Test', 100, false, true
                FROM generate_series(1, 2) AS events(id)
                """);

        var available = floodService.calcRisk(21.03, 105.85);
        assertThat(available.evidence()).hasSize(2);
        assertThat(available.model().historicalEventDays()).isEqualTo(1);
        assertThat(available.model().availability()).isEqualTo(Availability.AVAILABLE);
        assertThat(available.model().rain().forecast6hMm()).isEqualTo(10);

        jdbc.update("UPDATE flood_rain_grid SET fetched_at = CURRENT_TIMESTAMP - interval '91 minutes'");
        var stale = floodService.calcRisk(21.03, 105.85).model();
        assertThat(stale.availability()).isEqualTo(Availability.RAIN_UNAVAILABLE);
        assertThat(stale.rain()).isNull();
        assertThat(stale.alerts()).isEmpty();
    }

    @Test
    @Transactional
    void communityReportsRequireDistinctVotesAndDisappearWhenExpired() {
        UUID author = UUID.randomUUID();
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();
        var report = communityFlood.create(21.030012, 105.85, 2, 12, author);
        long id = report.id();
        assertThat(report.status()).isEqualTo("PENDING");
        assertThat(report.lat()).isEqualTo(21.03);
        assertThat(report.depthCm()).isEqualTo(12);
        assertThat(communityFlood.confirm(id, author).confirmCount()).isZero();
        assertThat(communityFlood.confirm(id, first).confirmCount()).isEqualTo(1);
        assertThat(communityFlood.confirm(id, first).confirmCount()).isEqualTo(1);
        assertThat(communityFlood.nearby(21.03, 105.85, first).getFirst().canConfirm()).isFalse();
        assertThat(communityFlood.nearby(21.03, 105.85, second).getFirst().canConfirm()).isTrue();
        assertThat(communityFlood.confirm(id, second).status()).isEqualTo("VERIFIED");
        assertThat(communityFlood.nearby(21.07, 105.85, second)).isEmpty();

        jdbc.update("UPDATE flood_report SET expires_at = CURRENT_TIMESTAMP - interval '1 second' WHERE id = ?", id);
        assertThat(communityFlood.nearby(21.03, 105.85, first)).isEmpty();
        communityFlood.expire();
        assertThat(jdbc.queryForObject("SELECT status FROM flood_report WHERE id = ?", String.class, id)).isEqualTo("EXPIRED");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM flood_report_confirmation WHERE report_id = ?", Long.class, id)).isZero();
        assertThatThrownBy(() -> communityFlood.confirm(id, UUID.randomUUID())).isInstanceOf(ResponseStatusException.class);
    }

    @Test
    @Transactional
    void amenityScoreHasFullCountsAndNearestDistancesForAllCategories() {
        String add = "INSERT INTO amenity (category, name, geom) VALUES ('school', 'Test', ST_MakePoint(?, 21.03)::geography)";
        for (double lng : new double[]{105.85, 105.851, 105.852, 105.853, 105.9}) {
            jdbc.update(add, lng);
        }
        var response = amenities.findNearby(21.03, 105.85);
        assertThat(response.accessScore()).isEqualTo(17);
        assertThat(response.categoryStats()).hasSize(6);
        var school = response.categoryStats().stream().filter(stat -> "school".equals(stat.category())).findFirst().orElseThrow();
        assertThat(school.count()).isEqualTo(4);
        assertThat(school.nearestDistanceM()).isZero();
        assertThat(amenities.findNearby(21.12, 105.85).accessScore()).isNull();
    }
}

