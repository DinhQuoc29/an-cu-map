package vn.ancu.rental.assistant;

import jakarta.validation.constraints.*;
import java.text.Normalizer;
import java.util.*;

record Criteria(
        @Pattern(regexp = "ROOM|APARTMENT|HOUSE") String kind,
        @Size(max=100) String district,
        @Positive Long minRent, @Positive Long maxRent, boolean below,
        @Positive Double minArea, boolean above, @Positive Double maxArea,
        @Size(max=120) String destination,
        @Pattern(regexp="motor_scooter|auto|pedestrian|bicycle") String mode,
        @Min(1) @Max(360) Integer minutes, boolean under,
        @Positive @Max(100000) Integer radiusM,
        @Size(max=6) List<@NotNull Amenity> amenities,
        @Positive @Max(10000) Integer amenityRadiusM,
        @Size(max=10) List<@NotNull Feature> required,
        @Size(max=10) List<@NotNull Feature> preferred,
        @Size(max=5) List<@NotNull Priority> priorities,
        boolean flood) {

    Criteria {
        amenities = unique(amenities);
        required = unique(required);
        preferred = unique(preferred);
        priorities = unique(priorities);
        destination = clean(destination);
        district = clean(district);
        if (minutes != null && mode == null) mode = "motor_scooter";
    }

    private static String clean(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }

    private static <T> List<T> unique(List<T> items) {
        return items == null ? List.of() : items.stream().distinct().toList();
    }

    static String fold(String text) {
        return Normalizer.normalize(text.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").replace('đ','d')
                .replaceAll("[^a-z0-9]+"," ").strip();
    }

    boolean wants(Priority key) {
        return priorities.contains(key);
    }

    enum Priority { price, travel, amenities, area, features }
    enum Amenity {
        hospital("bệnh viện"), clinic("phòng khám"), school("trường học"),
        market("chợ"), supermarket("siêu thị"), fuel("cây xăng");
        final String label;
        Amenity(String label) { this.label = label; }
    }
    enum Feature {
        balcony("ban công"), furnished("nội thất"), washer("máy giặt"),
        loft("gác", "gác lửng"), kitchen("bếp"), fridge("tủ lạnh"),
        ac("điều hòa", "máy lạnh"), desk("bàn làm việc", "góc làm việc"),
        window("cửa sổ"), privateBath("khép kín", "vệ sinh riêng", "wc riêng");

        final String label;
        final List<String> terms;
        Feature(String label, String... synonyms) {
            this.label = label;
            terms = new ArrayList<>(List.of(fold(label)));
            for (String s : synonyms) terms.add(fold(s));
        }

        boolean matches(String text) {
            for (String term : terms) {
                if (text.matches(".* (khong|chua|thieu)( he)?( co| trang bi)?( san| day du)? " + term + " .*")
                        || text.contains(" " + term + " khong co ")) return false;
            }
            return terms.stream().anyMatch(term -> text.contains(" " + term + " "));
        }
    }
}
