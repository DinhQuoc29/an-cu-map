package vn.ancu.weather;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import vn.ancu.common.DataField;
import vn.ancu.common.SourceType;

import java.time.Duration;
import java.time.Instant;

@Service
public class CurrentWeatherClient {
    private static final Logger log = LoggerFactory.getLogger(CurrentWeatherClient.class);
    private final WebClient client;
    private final int timeoutSeconds;

    public CurrentWeatherClient(WebClient.Builder builder,
            @Value("${weather.base-url:https://api.open-meteo.com}") String baseUrl,
            @Value("${weather.timeout-seconds:5}") int timeoutSeconds) {
        this.client = builder.clone().baseUrl(baseUrl).build();
        this.timeoutSeconds = timeoutSeconds;
    }

    @Cacheable(value = "currentTemperatureCache", unless = "#result == null")
    public Mono<DataField<Double>> fetchTemperature(double lat, double lng) {
        return client.get().uri(uri -> uri.path("/v1/forecast")
                        .queryParam("latitude", lat).queryParam("longitude", lng)
                        .queryParam("current", "temperature_2m")
                        .queryParam("timeformat", "unixtime")
                        .queryParam("forecast_days", 1).build())
                .retrieve().bodyToMono(WeatherResponse.class)
                .timeout(Duration.ofSeconds(timeoutSeconds))
                .flatMap(response -> {
                    Current current = response.current();
                    if (current == null || current.time() == null || current.time() <= 0
                            || current.temperature() == null || !Double.isFinite(current.temperature())
                            || response.units() == null || !"°C".equals(response.units().temperature())) {
                        return Mono.empty();
                    }
                    return Mono.just(new DataField<>(current.temperature(), "°C", SourceType.MODELED,
                            "Open-Meteo Forecast", null, Instant.ofEpochSecond(current.time())));
                })
                .onErrorResume(ex -> {
                    log.warn("Open-Meteo current temperature unavailable: {}", ex.getClass().getSimpleName());
                    return Mono.empty();
                });
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record WeatherResponse(Current current, @JsonProperty("current_units") CurrentUnits units) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Current(Long time, @JsonProperty("temperature_2m") Double temperature) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CurrentUnits(@JsonProperty("temperature_2m") String temperature) {}
}
