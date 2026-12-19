package vn.ancu.rental.assistant;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import vn.ancu.routing.ValhallaClient;
import vn.ancu.routing.ValhallaClient.Point;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
class TravelTimes {
    record Key(Point origin, Point dest, String mode) {}
    private final Cache<Key,Integer> times = Caffeine.newBuilder()
            .maximumSize(10000).expireAfterWrite(Duration.ofMinutes(15)).build();
    private final ValhallaClient client;

    TravelTimes(ValhallaClient client) { this.client = client; }

    Map<Point,Integer> estimate(List<Point> origins, Point dest, String mode) {
        var result = new ConcurrentHashMap<Point,Integer>();
        Flux.fromIterable(origins).distinct().filter(origin -> {
            var hit = times.getIfPresent(new Key(origin,dest,mode));
            if (hit == null) return true;
            result.put(origin,hit);
            return false;
        }).buffer(25).flatMap(group -> client.matrix(group,dest,mode).doOnNext(rows -> {
            for (var row : rows) {
                var cell = row.path(0);
                int i = cell.path("from_index").asInt(-1);
                int seconds = cell.path("time").asInt(-1);
                if (i < 0 || i >= group.size() || seconds < 0 || seconds > 86400) continue;
                Point origin = group.get(i);
                times.put(new Key(origin,dest,mode),seconds);
                result.put(origin,seconds);
            }
        }).onErrorResume(error -> Mono.empty()), 3)
                .take(Duration.ofSeconds(7)).then().block();
        return result;
    }
}
