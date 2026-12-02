package vn.ancu.flood.model;

import java.util.ArrayList;
import java.util.List;

/** Grid indices share the bounds of HanoiArea. Terrain cells use hundredths of a degree. */
final class FloodGrid {
    private static final int SOUTH = 2085;
    private static final int NORTH = 2140;
    private static final int WEST = 10528;
    private static final int EAST = 10605;
    private static final int WEATHER_STEP = 10;

    private FloodGrid() {}

    static Cell terrain(double lat, double lng) {
        return new Cell(index(lat, NORTH), index(lng, EAST));
    }

    static Cell weather(double lat, double lng) {
        Cell fine = terrain(lat, lng);
        return new Cell((fine.row - SOUTH) / WEATHER_STEP, (fine.col - WEST) / WEATHER_STEP);
    }

    static List<WeatherPoint> weatherPoints() {
        var cells = new ArrayList<WeatherPoint>();
        for (int lat = SOUTH; lat < NORTH; lat += WEATHER_STEP) {
            for (int lng = WEST; lng < EAST; lng += WEATHER_STEP) {
                var cell = new Cell((lat - SOUTH) / WEATHER_STEP, (lng - WEST) / WEATHER_STEP);
                cells.add(new WeatherPoint(cell, center(lat, NORTH), center(lng, EAST)));
            }
        }
        return List.copyOf(cells);
    }

    private static int index(double coordinate, int upper) {
        return Math.min(upper - 1, (int) Math.floor(coordinate * 100 + 1e-8));
    }

    private static double center(int start, int upper) {
        return (start + Math.min(start + WEATHER_STEP, upper)) / 200.0;
    }

    record Cell(int row, int col) {}
    record WeatherPoint(Cell cell, double lat, double lng) {}
}
