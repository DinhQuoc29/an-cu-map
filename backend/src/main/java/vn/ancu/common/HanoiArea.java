package vn.ancu.common;

/** Bounding box covered by the project's Hanoi routing extract. */
public final class HanoiArea {
    private HanoiArea() {}

    public static boolean contains(double lat, double lng) {
        return lat >= 20.85 && lat <= 21.40 && lng >= 105.28 && lng <= 106.05;
    }
}
