package vn.ancu.flood.model;

import org.springframework.stereotype.Service;
import vn.ancu.common.HanoiArea;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static vn.ancu.flood.model.FloodModelAssessment.*;

@Service
public class FloodModelService {
    private static final String VERSION = "hanoi-screening-v1";
    private final FloodModelStore store;

    FloodModelService(FloodModelStore store) {
        this.store = store;
    }

    public FloodModelAssessment assess(double lat, double lng, long historyDays, double radiusM) {
        if (!HanoiArea.contains(lat, lng)) return null;
        Terrain terrain = store.terrain(FloodGrid.terrain(lat, lng));
        Rain rain = store.rain(FloodGrid.weather(lat, lng), Instant.now());
        return evaluate(terrain, rain, historyDays, store.activeVerified(lat, lng, radiusM));
    }

    static FloodModelAssessment evaluate(Terrain terrain, Rain rain, long historyDays, FloodModelStore.CommunitySignal community) {
        Availability availability = availability(terrain, rain);
        Integer index = null;
        Level level = null;
        var alerts = new ArrayList<Alert>();
        if (community.count() > 0) {
            alerts.add(new Alert(AlertType.COMMUNITY_VERIFIED, "VERIFIED", community.earliestExpiry(), community.count()));
        }
        if (availability == Availability.AVAILABLE) {
            double rainFactor = Math.max(rain.past24hMm() / 100,
                    Math.max(rain.forecast6hMm() / 50, rain.forecastPeak1hMm() / 25));
            double terrainFactor = terrain.relativeLowM() / 5;
            double historyFactor = historyDays / 3.0;
            index = (int) Math.round(60 * cap(rainFactor) + 25 * cap(terrainFactor) + 15 * cap(historyFactor));
            level = index >= 60 ? Level.ELEVATED : index >= 35 ? Level.WATCH : Level.LOW_SIGNAL;
        }
        if (rain != null && (rain.past24hMm() >= 60 || rain.forecast6hMm() >= 30 || rain.forecastPeak1hMm() >= 15)) {
            boolean supportingSignal = terrain != null && (terrain.relativeLowM() >= 2 || historyDays > 0);
            alerts.add(new Alert(supportingSignal ? AlertType.FLOOD_WATCH : AlertType.RAIN_SIGNAL,
                    "MODELED", rain.validUntil(), null));
        }
        return new FloodModelAssessment(VERSION, availability, index, level, terrain, rain, historyDays, List.copyOf(alerts));
    }

    private static double cap(double factor) {
        return Math.min(1, Math.max(0, factor));
    }

    private static Availability availability(Terrain terrain, Rain rain) {
        if (terrain == null && rain == null) return Availability.INPUTS_UNAVAILABLE;
        if (terrain == null) return Availability.TERRAIN_UNAVAILABLE;
        if (rain == null) return Availability.RAIN_UNAVAILABLE;
        return Availability.AVAILABLE;
    }
}
