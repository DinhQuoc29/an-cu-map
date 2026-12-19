package vn.ancu.rental.assistant;

import org.springframework.stereotype.Service;
import vn.ancu.rental.RentalListings.Listing;
import vn.ancu.routing.ValhallaClient.Point;
import java.util.*;
import java.util.function.ToDoubleFunction;
import static vn.ancu.rental.assistant.Criteria.*;

@Service
class RentalRankingService {
    static class Candidate {
        final Listing item;
        final Point origin;
        final Map<Amenity,Integer> nearby = new EnumMap<>(Amenity.class);
        final List<Feature> features;
        final Integer distance;
        Integer seconds;
        double score;

        Candidate(Listing item, Criteria c, Integer distance) {
            this.item = item;
            this.distance = distance;
            origin = new Point(item.lat(),item.lng());
            String text = " " + fold(item.title()+" "+item.description()) + " ";
            features = requested(c).stream().filter(f -> f.matches(text)).toList();
        }

        boolean matches(Criteria c) {
            if (c.district()!=null && !(" "+fold(item.address())+" ").contains(" "+fold(c.district())+" ")) return false;
            if (c.below() && c.maxRent()!=null && item.rent() >= c.maxRent()) return false;
            if (c.above() && c.minArea()!=null && item.area().doubleValue() <= c.minArea()) return false;
            if (c.radiusM()!=null && (distance==null || distance > c.radiusM())) return false;
            return features.containsAll(c.required());
        }

        boolean inTime(Criteria c) {
            return c.minutes()==null || (seconds!=null && seconds <= c.minutes()*60 - (c.under()?1:0));
        }

        boolean nearEnough(Criteria c) {
            return c.amenityRadiusM()==null || c.amenities().stream()
                    .allMatch(a -> nearby.getOrDefault(a,Integer.MAX_VALUE) <= c.amenityRadiusM());
        }
    }

    static Set<Feature> requested(Criteria criteria) {
        var set = new LinkedHashSet<>(criteria.required());
        set.addAll(criteria.preferred());
        return set;
    }

    // Relative utility within the matching set. Ties share the same points.
    private record Metric(double weight, ToDoubleFunction<Candidate> value) {}

    void rank(List<Candidate> rows, Criteria c) {
        if (rows.isEmpty()) return;
        var metrics = new EnumMap<Priority,Metric>(Priority.class);
        if (c.maxRent()!=null || c.minRent()!=null || c.wants(Priority.price))
            metrics.put(Priority.price,new Metric(35,r -> -r.item.rent()));
        if (c.minArea()!=null || c.maxArea()!=null || c.wants(Priority.area))
            metrics.put(Priority.area,new Metric(15,r -> r.item.area().doubleValue()));
        if (c.destination()!=null)
            metrics.put(Priority.travel,new Metric(30,r -> c.mode()==null ? -r.distance
                    : r.seconds==null ? Double.NaN : -r.seconds));
        if (!c.amenities().isEmpty())
            metrics.put(Priority.amenities,new Metric(15,r -> r.nearby.values().stream()
                    .mapToDouble(d -> Math.max(0,1-d/(double)Math.max(2000,Objects.requireNonNullElse(c.amenityRadiusM(),0))))
                    .sum()/c.amenities().size()));
        int n = requested(c).size();
        if (n>0) metrics.put(Priority.features,new Metric(5,r -> r.features.size()/(double)n));

        rows.forEach(r -> r.score=0);
        double total = 0;
        for (var entry : metrics.entrySet()) {
            var key = entry.getKey();
            var metric = entry.getValue();
            var stats = rows.stream().mapToDouble(metric.value()).filter(Double::isFinite).summaryStatistics();
            if (stats.getCount()==0) continue;
            double weight = metric.weight() * (c.wants(key)?2:1);
            total += weight;
            for (var row : rows) {
                double value = metric.value().applyAsDouble(row);
                if (!Double.isFinite(value)) continue;
                if (key != Priority.features && key != Priority.amenities)
                    value = stats.getMax()==stats.getMin() ? 1 : (value-stats.getMin())/(stats.getMax()-stats.getMin());
                row.score += value * weight;
            }
        }
        for (var r : rows) r.score = total==0 ? 100 : 100*r.score/total;
        rows.sort(Comparator.comparingDouble((Candidate r) -> r.score).reversed()
                .thenComparing(r -> r.item.updatedAt(),Comparator.reverseOrder())
                .thenComparingLong(r -> r.item.id()));
    }
}
