package vn.ancu.flood.model;

import java.time.Instant;
import java.util.List;

public record FloodModelAssessment(
        String version, Availability availability, Integer signalIndex, Level level,
        Terrain terrain, Rain rain, long historicalEventDays, List<Alert> alerts
) {
    public enum Availability { AVAILABLE, TERRAIN_UNAVAILABLE, RAIN_UNAVAILABLE, INPUTS_UNAVAILABLE }
    public enum Level { LOW_SIGNAL, WATCH, ELEVATED }
    public enum AlertType { RAIN_SIGNAL, FLOOD_WATCH, COMMUNITY_VERIFIED }

    public record Terrain(double localMedianM, double surroundingMedianM, double relativeLowM, Instant importedAt) {}
    public record Rain(double past24hMm, double forecast6hMm, double forecastPeak1hMm,
                       Instant windowStart, Instant fetchedAt, Instant validUntil) {}
    public record Alert(AlertType type, String sourceType, Instant validUntil, Integer reportCount) {}
}
