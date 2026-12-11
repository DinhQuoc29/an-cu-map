package vn.ancu.airquality;

import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import vn.ancu.common.SourceType;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.stream.IntStream;
import static org.assertj.core.api.Assertions.assertThat;

class OpenMeteoClientTest {
    private final OpenMeteoClient client = new OpenMeteoClient(WebClient.builder(), "http://localhost:9999", 1);
    private final LocalDate start = LocalDate.of(2024, 1, 1);
    private final LocalDate end = start.plusDays(364);

    @Test
    void currentAirQualityUsesUpstreamValuesAndModelTimestamp() {
        var result = currentClient("""
                {"current":{"time":1796950800,"interval":3600,"us_aqi":77,"pm10":30.5}}
                """).fetchCurrentAirQuality(21.03, 105.85).block();
        assertThat(result).isNotNull();
        assertThat(result.aqi().value()).isEqualTo(77L);
        assertThat(result.aqi().sourceType()).isEqualTo(SourceType.MODELED);
        assertThat(result.aqi().updatedAt()).isEqualTo(Instant.parse("2026-12-11T01:00:00Z"));
        assertThat(result.pm10().value()).isEqualTo(30.5);
        assertThat(result.pm10().unit()).isEqualTo("µg/m³");
        assertThat(result.pm10().updatedAt()).isEqualTo(result.aqi().updatedAt());

        var json = new ObjectMapper().findAndRegisterModules().valueToTree(result);
        assertThat(json.path("value").asLong()).isEqualTo(77L);
        assertThat(json.path("pm10").path("value").asDouble()).isEqualTo(30.5);
    }

    @Test
    void currentAirQualityKeepsEitherAvailableReading() {
        var pm10Only = currentClient("""
                {"current":{"time":1796950800,"us_aqi":null,"pm10":0}}
                """).fetchCurrentAirQuality(21.03, 105.85).block();
        assertThat(pm10Only).isNotNull();
        assertThat(pm10Only.aqi()).isNull();
        assertThat(pm10Only.pm10().value()).isZero();
        var json = new ObjectMapper().findAndRegisterModules().valueToTree(pm10Only);
        assertThat(json.has("value")).isFalse();

        var aqiOnly = currentClient("""
                {"current":{"time":1796950800,"us_aqi":77,"pm10":-1}}
                """).fetchCurrentAirQuality(21.03, 105.85).block();
        assertThat(aqiOnly).isNotNull();
        assertThat(aqiOnly.aqi().value()).isEqualTo(77L);
        assertThat(aqiOnly.pm10()).isNull();
    }

    @Test
    void missingCurrentAirQualityReturnsNoContent() {
        var controller = new AirQualityController(currentClient("""
                {"current":{"time":1796950800,"us_aqi":null}}
                """));
        var response = controller.getCurrentAirQuality(21.03, 105.85).block();
        assertThat(response).isNotNull();
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(response.getBody()).isNull();
    }

    private OpenMeteoClient currentClient(String json) {
        var builder = WebClient.builder().exchangeFunction(request -> {
            assertThat(request.url().getPath()).isEqualTo("/v1/air-quality");
            assertThat(request.url().getQuery()).contains(
                    "latitude=21.03", "longitude=105.85", "current=us_aqi,pm10", "domains=cams_global", "timeformat=unixtime");
            return Mono.just(ClientResponse.create(HttpStatus.OK)
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE).body(json).build());
        });
        return new OpenMeteoClient(builder, "http://example.test", 1);
    }

    @Test
    void annualMeanIncludesPeriodAndCoverage() {
        var times = IntStream.range(0, 8760).mapToObj(i -> start.atStartOfDay().plusHours(i).toString()).toList();
        var values = new ArrayList<>(Collections.nCopies(8760, 25.0));
        values.set(0, null);
        var result = client.toAnnualAverage(new OpenMeteoClient.OpenMeteoResponse(
                new OpenMeteoClient.Hourly(times, values)), start, end).block();
        assertThat(result).isNotNull();
        assertThat(result.pm25().value()).isEqualTo(25);
        assertThat(result.validHours()).isEqualTo(8759);
        assertThat(result.expectedHours()).isEqualTo(8760);
        assertThat(result.periodStart()).isEqualTo(start);
    }

    @Test
    void emptyOrSparseDataDoesNotBecomeZeroPollution() {
        var times = IntStream.range(0, 24).mapToObj(i -> start.atStartOfDay().plusHours(i).toString()).toList();
        var sparse = new OpenMeteoClient.OpenMeteoResponse(new OpenMeteoClient.Hourly(times, Collections.nCopies(24, 0.0)));
        assertThat(client.toAnnualAverage(sparse, start, end).block()).isNull();
        assertThat(client.toAnnualAverage(new OpenMeteoClient.OpenMeteoResponse(null), start, end).block()).isNull();
    }

    @Test
    void repeatedHoursDoNotFabricateAnnualCoverage() {
        var repeated = new OpenMeteoClient.OpenMeteoResponse(new OpenMeteoClient.Hourly(
                Collections.nCopies(8760, "2024-01-01T00:00"), Collections.nCopies(8760, 10.0)));
        assertThat(client.toAnnualAverage(repeated, start, end).block()).isNull();
    }
}
