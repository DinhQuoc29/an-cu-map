package vn.ancu.flood.model;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.stream.Collectors;

@Component
class RainForecastClient {
    private static final int HOUR_SECONDS = 3600;
    private final WebClient client;

    RainForecastClient(WebClient.Builder builder,
                       @Value("${flood.rain.base-url:https://api.open-meteo.com}") String baseUrl) {
        this.client = builder.clone().baseUrl(baseUrl).build();
    }

    List<Estimate> fetch(List<FloodGrid.WeatherPoint> points, Instant start) {
        String latitudes = points.stream().map(p -> Double.toString(p.lat())).collect(Collectors.joining(","));
        String longitudes = points.stream().map(p -> Double.toString(p.lng())).collect(Collectors.joining(","));
        JsonNode response = client.get().uri(uri -> uri.path("/v1/forecast")
                        .queryParam("latitude", latitudes).queryParam("longitude", longitudes)
                        .queryParam("hourly", "precipitation").queryParam("past_hours", 25)
                        .queryParam("forecast_hours", 8).queryParam("timeformat", "unixtime")
                        .queryParam("timezone", "GMT").queryParam("cell_selection", "nearest").build())
                .retrieve().bodyToMono(JsonNode.class).timeout(Duration.ofSeconds(12)).block();
        if (response == null) throw new IllegalArgumentException("Empty rainfall response");
        if (points.size() == 1 && response.isObject()) return List.of(summarize(response, start));
        if (!response.isArray() || response.size() != points.size()) {
            throw new IllegalArgumentException("Unexpected number of weather grid results");
        }
        var estimates = new ArrayList<Estimate>(points.size());
        for (JsonNode gridCell : response) estimates.add(summarize(gridCell, start));
        return estimates;
    }

    static Estimate summarize(JsonNode data, Instant start) {
        JsonNode time = data.path("hourly").path("time");
        JsonNode rain = data.path("hourly").path("precipitation");
        if (!"mm".equals(data.path("hourly_units").path("precipitation").asText())
                || !time.isArray() || !rain.isArray() || time.size() != rain.size()) {
            throw new IllegalArgumentException("Invalid rainfall series");
        }
        var amounts = new HashMap<Long, Double>();
        for (int i = 0; i < time.size(); i++) {
            if (!time.get(i).isIntegralNumber() || !rain.get(i).isNumber()) continue;
            double mm = rain.get(i).doubleValue();
            if (Double.isFinite(mm) && mm >= 0 && amounts.putIfAbsent(time.get(i).longValue(), mm) != null) {
                throw new IllegalArgumentException("Duplicate rainfall timestamp");
            }
        }

        double past24 = 0, future6 = 0, peak1 = 0;
        // Each API sample measures the preceding hour. The sample at start belongs to the past window.
        for (int hour = -23; hour <= 6; hour++) {
            Double mm = amounts.get(start.getEpochSecond() + (long) hour * HOUR_SECONDS);
            if (mm == null) throw new IllegalArgumentException("Incomplete rainfall window");
            if (hour <= 0) {
                past24 += mm;
            } else {
                future6 += mm;
                peak1 = Math.max(peak1, mm);
            }
        }
        return new Estimate(past24, future6, peak1);
    }

    record Estimate(double past24hMm, double forecast6hMm, double forecastPeak1hMm) {}
}
