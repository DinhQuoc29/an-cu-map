package vn.ancu.weather;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import vn.ancu.common.SourceType;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class CurrentWeatherClientTest {
    @Test
    void returnsTemperatureWithForecastTimestampAndSource() {
        var client = client("""
                {"current_units":{"temperature_2m":"°C"},
                 "current":{"time":1796950800,"temperature_2m":23.4}}
                """);
        var result = client.fetchTemperature(21.03, 105.85).block();
        assertThat(result).isNotNull();
        assertThat(result.value()).isEqualTo(23.4);
        assertThat(result.unit()).isEqualTo("°C");
        assertThat(result.sourceType()).isEqualTo(SourceType.MODELED);
        assertThat(result.updatedAt()).isEqualTo(Instant.parse("2026-12-11T01:00:00Z"));
    }

    @Test
    void missingTemperatureDoesNotFabricateAReading() {
        var response = new WeatherController(client("""
                {"current_units":{"temperature_2m":"°C"},
                 "current":{"time":1796950800,"temperature_2m":null}}
                """)).currentTemperature(21.03, 105.85).block();
        assertThat(response).isNotNull();
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    }

    private CurrentWeatherClient client(String json) {
        var builder = WebClient.builder().exchangeFunction(request -> {
            assertThat(request.url().getPath()).isEqualTo("/v1/forecast");
            assertThat(request.url().getQuery()).contains(
                    "latitude=21.03", "longitude=105.85", "current=temperature_2m", "timeformat=unixtime");
            return Mono.just(ClientResponse.create(HttpStatus.OK)
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE).body(json).build());
        });
        return new CurrentWeatherClient(builder, "http://example.test", 1);
    }
}
