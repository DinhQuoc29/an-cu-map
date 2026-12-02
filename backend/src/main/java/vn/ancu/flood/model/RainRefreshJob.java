package vn.ancu.flood.model;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;

@Component
@ConditionalOnProperty(name = "flood.rain.enabled", matchIfMissing = true)
class RainRefreshJob {
    private static final Logger log = LoggerFactory.getLogger(RainRefreshJob.class);
    private static final int BATCH_SIZE = 16;
    private final FloodModelStore store;
    private final RainForecastClient forecast;

    RainRefreshJob(FloodModelStore store, RainForecastClient forecast) {
        this.store = store;
        this.forecast = forecast;
    }

    @Scheduled(initialDelay = 5_000, fixedDelay = 15 * 60_000)
    void refresh() {
        Instant now = Instant.now();
        Instant window = now.truncatedTo(ChronoUnit.HOURS);
        try {
            if (store.lastRainRefresh().isAfter(now.minus(Duration.ofMinutes(50)))) return;
            var points = FloodGrid.weatherPoints();
            var snapshot = new ArrayList<FloodModelStore.RainCell>(points.size());
            for (int i = 0; i < points.size(); i += BATCH_SIZE) {
                var batch = points.subList(i, Math.min(i + BATCH_SIZE, points.size()));
                var estimates = forecast.fetch(batch, window);
                for (int j = 0; j < batch.size(); j++) {
                    snapshot.add(new FloodModelStore.RainCell(batch.get(j).cell(), estimates.get(j)));
                }
            }
            store.saveRain(snapshot, window, now);
            log.info("Updated rainfall inputs for {} Hanoi cells", snapshot.size());
        } catch (RuntimeException ex) {
            log.warn("Rainfall update failed ({}). Previously fetched data expires after 90 minutes.",
                    ex.getClass().getSimpleName());
        }
    }
}
