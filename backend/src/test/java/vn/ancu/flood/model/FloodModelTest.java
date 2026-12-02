package vn.ancu.flood.model;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static vn.ancu.flood.model.FloodModelAssessment.*;

class FloodModelTest {
    private static final Instant WINDOW = Instant.parse("2026-08-01T08:00:00Z");

    @Test
    void rainfallSamplesCountThePrecedingHour() {
        var estimate = RainForecastClient.summarize(rainfallSeries(), WINDOW);

        assertThat(estimate.past24hMm()).isEqualTo(24);
        assertThat(estimate.forecast6hMm()).isEqualTo(30);
        assertThat(estimate.forecastPeak1hMm()).isEqualTo(20);
    }

    @Test
    void missingAndDuplicateSamplesInvalidateTheWindow() {
        var missing = rainfallSeries();
        ((ArrayNode) missing.path("hourly").path("precipitation")).setNull(24);
        assertThatThrownBy(() -> RainForecastClient.summarize(missing, WINDOW))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Incomplete rainfall window");

        var duplicate = rainfallSeries();
        ArrayNode times = (ArrayNode) duplicate.path("hourly").path("time");
        times.set(24, times.get(25));
        assertThatThrownBy(() -> RainForecastClient.summarize(duplicate, WINDOW))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Duplicate rainfall timestamp");
    }

    @Test
    void rainAndLocalDepressionProduceAFloodWatch() {
        var terrain = new Terrain(5, 8, 3, WINDOW);
        var rain = new Rain(70, 32, 16, WINDOW, WINDOW, WINDOW.plusSeconds(5_400));
        var result = FloodModelService.evaluate(terrain, rain, 1, new FloodModelStore.CommunitySignal(0, null));

        assertThat(result.signalIndex()).isEqualTo(62);
        assertThat(result.level()).isEqualTo(Level.ELEVATED);
        assertThat(result.alerts()).containsExactly(new Alert(AlertType.FLOOD_WATCH, "MODELED", rain.validUntil(), null));

        var rainOnly = FloodModelService.evaluate(null, rain, 1, new FloodModelStore.CommunitySignal(0, null));
        assertThat(rainOnly.signalIndex()).isNull();
        assertThat(rainOnly.alerts()).containsExactly(new Alert(AlertType.RAIN_SIGNAL, "MODELED", rain.validUntil(), null));
    }

    @Test
    void missingWeatherAndTerrainStillAllowVerifiedReports() {
        var expires = WINDOW.plusSeconds(3600);
        var result = FloodModelService.evaluate(null, null, 0, new FloodModelStore.CommunitySignal(2, expires));

        assertThat(result.availability()).isEqualTo(Availability.INPUTS_UNAVAILABLE);
        assertThat(result.signalIndex()).isNull();
        assertThat(result.alerts()).containsExactly(new Alert(AlertType.COMMUNITY_VERIFIED, "VERIFIED", expires, 2));
    }

    private static ObjectNode rainfallSeries() {
        var series = new ObjectMapper().createObjectNode();
        series.putObject("hourly_units").put("precipitation", "mm");
        var hourly = series.putObject("hourly");
        var times = hourly.putArray("time");
        var values = hourly.putArray("precipitation");
        for (int hour = -24; hour <= 7; hour++) {
            times.add(WINDOW.getEpochSecond() + hour * 3600L);
            values.add(hour <= 0 ? 1 : (hour == 2 ? 20 : 2));
        }
        return series;
    }
}
