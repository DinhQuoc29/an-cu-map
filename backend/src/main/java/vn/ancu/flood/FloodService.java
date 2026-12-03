package vn.ancu.flood;

import org.springframework.stereotype.Service;
import vn.ancu.flood.model.FloodModelService;

/** Historical evidence is not a calibrated flood probability or a current warning. */
@Service
public class FloodService {
    private static final double SEARCH_RADIUS_M = 500;
    private final FloodPointRepository repository;
    private final FloodModelService modelService;

    public FloodService(FloodPointRepository repository, FloodModelService modelService) {
        this.repository = repository;
        this.modelService = modelService;
    }

    public FloodRiskResponseDto calcRisk(double lat, double lng) {
        var evidence = repository.findActiveNearby(lat, lng, SEARCH_RADIUS_M).stream()
                .map(row -> new FloodEvidenceDto(row.getId(), row.getLocationLabel(), row.getEventDate(),
                        row.getSourceName(), row.getSourceUrl(), row.getDepthCm(),
                        row.getLocationPrecisionM(), row.getDistanceM(), row.getLat(), row.getLng()))
                .toList();
        long eventDays = evidence.stream().map(FloodEvidenceDto::eventDate).distinct().count();
        var model = modelService.assess(lat, lng, eventDays, SEARCH_RADIUS_M);
        return new FloodRiskResponseDto(null, evidence.size(), evidence,
                evidence.isEmpty() ? "INSUFFICIENT_DATA" : "HISTORICAL_EVIDENCE", SEARCH_RADIUS_M, model);
    }
}
