package vn.ancu;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import vn.ancu.amenity.AmenityService;
import vn.ancu.flood.FloodService;
import vn.ancu.flood.model.FloodModelAssessment.Availability;
import static org.assertj.core.api.Assertions.assertThat;

/**
 * Smoke test: khởi động Spring context với PostGIS thật (Testcontainers).
 * Cần Docker chạy.
 */
@SpringBootTest(properties = {"flood.rain.enabled=false", "assistant.local-url=http://127.0.0.1:1", "assistant.enabled=true",
        "assistant.include-generated=false"})
@AutoConfigureMockMvc
@Testcontainers
class AnCuApplicationTests {
    @Autowired MockMvc http;

    private MockHttpSession register(String username) throws Exception {
        var result = http.perform(post("/api/rentals/account/register").header("X-AnCu-Request", "1")
                        .contentType("application/json").content("""
                          {"credentials":{"username":"%s","password":"sample-test-pass"},
                           "displayName":"Publisher","role":"MANAGER"}
                          """.formatted(username)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.passwordHash").doesNotExist()).andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    @Test
    @Transactional
    void assistantFiltersBeyondFirstPageAndExcludesInactiveAndNegatedFeatures() throws Exception {
        jdbc.update("""
                INSERT INTO rental_account (username,password_hash,display_name,role)
                VALUES ('assistant-test','!','Test','OWNER')
                """);
        jdbc.update("""
                INSERT INTO rental_listing(account_id,title,kind,address,lat,lng,rent,area,phone,description,available)
                SELECT a.id,'Phòng ' || n,'ROOM','Cầu Giấy',21.03,105.85,3000000 + n*50000,26,
                  '0900000000', CASE WHEN n=1 THEN 'Không có ban công' ELSE 'Co ban cong' END,n<>2
                FROM rental_account a CROSS JOIN generate_series(1,40) AS n WHERE username='assistant-test'
                """);
        jdbc.update("INSERT INTO amenity(category,name,geom) VALUES ('school','School',ST_MakePoint(105.85,21.03)::geography)");
        String prefix="/api/rentals/assistant/";
        http.perform(post(prefix+"chat").header("X-AnCu-Request","1").contentType("application/json")
                .content("""
                  {"message":"Phòng trọ dưới 4,5 triệu có ban công trên 25m2 ở Cầu Giấy"}
                """)).andExpect(status().isOk()).andExpect(jsonPath("$.total").value(27))
                .andExpect(jsonPath("$.matches.length()").value(3))
                .andExpect(jsonPath("$.matches[0].listing.title").value("Phòng 3"))
                .andExpect(jsonPath("$.matches[0].listing.demo").value(false));
        http.perform(post(prefix+"search").header("X-AnCu-Request","1").contentType("application/json")
                .content("""
                  {"criteria":{"district":"Cau Giay","required":["balcony"],"amenities":["school"],
                      "amenityRadiusM":500,"destination":"Test","radiusM":500},
                   "target":{"lat":21.03,"lon":105.85},"offset":3}
                """)).andExpect(status().isOk()).andExpect(jsonPath("$.total").value(38))
                .andExpect(jsonPath("$.matches.length()").value(5))
                .andExpect(jsonPath("$.matches[0].rank").value(4))
                .andExpect(jsonPath("$.matches[0].nearby.school").value(0));
        http.perform(post(prefix+"chat").servletPath(prefix+"chat").contentType("application/json").content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @Transactional
    void rentalMapAndPagesIncludeGeneratedLocationsByDefault() throws Exception {
        jdbc.update("""
                INSERT INTO rental_account (username,password_hash,display_name,role)
                VALUES ('demo:test','!','Sample','MANAGER')
                """);
        jdbc.update("""
                INSERT INTO rental_listing(account_id,title,kind,address,lat,lng,rent,area,phone,description,demo_key,demo_owner_name)
                SELECT a.id,'Room','ROOM','Demo street',21.03,105.85,4000000,22,
                  '000' || lpad(n::text,7,'0'),'','test-' || n,'Nguyễn Minh Anh'
                FROM rental_account a CROSS JOIN generate_series(1,35) AS n WHERE username='demo:test'
                """);
        jdbc.update("""
                INSERT INTO rental_listing(account_id,title,kind,address,lat,lng,rent,area,phone,description)
                SELECT id,'Studio','ROOM','Demo street',21.03,105.85,4500000,25,'0900000000',''
                FROM rental_account WHERE username='demo:test'
                """);
        http.perform(get("/api/rentals/map").param("q","demo street"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(36))
                .andExpect(jsonPath("$[0].demo").value(false))
                .andExpect(jsonPath("$[35].demo").value(true));
        http.perform(get("/api/rentals").param("page","1").param("q","demo street"))
                .andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].phone").value("0000000006"))
                .andExpect(jsonPath("$[0].displayName").value("Nguyễn Minh Anh"));
        http.perform(post("/api/rentals/assistant/search").header("X-AnCu-Request","1")
                        .contentType("application/json").content("""
                            {"criteria":{"district":"Demo street"},"includeGenerated":true}
                        """))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.matches[0].listing.demo").value(false));
        for (String path : new String[]{"/api/rentals/map", "/api/rentals"}) {
            http.perform(get(path).param("q","demo street").param("includeGenerated","false"))
                    .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].demo").value(false));
            http.perform(get(path).param("q","room").param("includeGenerated","false"))
                    .andExpect(jsonPath("$").isEmpty());
        }
    }

    @Test
    void onlyPublisherCanManageRentalsAndWithdrawTheirPhotos() throws Exception {
        var owner = register("manager1");
        var other = register("owner2");
        String api = "/api/rentals";
        var data = new MockMultipartFile("data", "data", "application/json", """
                {"title":"Studio","address":"Ha Noi","kind":"ROOM","area":22,"rent":4100000,
                 "lat":21.03,"lng":105.85,"phone":"0900000000","description":"","keepPhotos":[]}
                """.getBytes());
        var image = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(5, 5, 1), "png", image);
        var photo = new MockMultipartFile("photos","room.png","image/png", image.toByteArray());
        var created = http.perform(multipart(api).file(data).file(photo).session(owner).header("X-AnCu-Request","1"))
                .andExpect(status().isOk()).andReturn();
        String path = api + "/" + created.getResponse().getContentAsString();
        http.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Studio"));
        String url = api + "/photos/" + jdbc.queryForObject("SELECT id FROM rental_photo", Long.class);
        http.perform(get(api)).andExpect(jsonPath("$[0].title").value("Studio"));
        http.perform(get(url)).andExpect(status().isOk()).andExpect(content().contentType("image/jpeg"));
        http.perform(get(api).param("mine","true")).andExpect(status().isUnauthorized());
        http.perform(multipart(path).file(data).session(other).header("X-AnCu-Request","1")).andExpect(status().isNotFound());
        http.perform(delete(path).session(other).header("X-AnCu-Request","1")).andExpect(status().isNotFound());
        http.perform(put(path + "/availability").param("available","false").session(owner).header("X-AnCu-Request","1"))
                .andExpect(status().isOk());
        http.perform(get(api)).andExpect(jsonPath("$").isEmpty());
        http.perform(get(path)).andExpect(status().isNotFound());
        http.perform(get(url)).andExpect(status().isNotFound());
        http.perform(get(url).session(owner)).andExpect(status().isOk());
        http.perform(delete(path).session(owner).header("X-AnCu-Request","1")).andExpect(status().isOk());
        http.perform(get(url).session(owner)).andExpect(status().isNotFound());
    }

    @Autowired JdbcTemplate jdbc;
    @Autowired FloodService floodService;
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

