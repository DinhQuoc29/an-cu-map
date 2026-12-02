package vn.ancu.flood;

import vn.ancu.common.DataField;
import vn.ancu.flood.model.FloodModelAssessment;
import java.util.List;

/** DTO response nguy cơ ngập */
public record FloodRiskResponseDto(
        DataField<Integer> riskScore,   // null until a flood risk model is calibrated
        int nearbyPointsCount,
        List<FloodEvidenceDto> evidence,
        String assessmentStatus,
        double radiusM,
        FloodModelAssessment model
) {
    public FloodRiskResponseDto(DataField<Integer> riskScore, int nearbyPointsCount) {
        this(riskScore, nearbyPointsCount, List.of(), "INSUFFICIENT_DATA", 500, null);
    }
}

