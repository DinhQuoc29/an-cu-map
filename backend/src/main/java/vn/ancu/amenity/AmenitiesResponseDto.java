package vn.ancu.amenity;

import java.util.List;

/** DTO response danh sách tiện ích */
public record AmenitiesResponseDto(
        List<AmenityItemDto> items,
        double radiusM,
        Integer accessScore,
        List<AmenityCategoryStats> categoryStats
) {
    public AmenitiesResponseDto(List<AmenityItemDto> items, double radiusM) {
        this(items, radiusM, null, List.of());
    }
}

