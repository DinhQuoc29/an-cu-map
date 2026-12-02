package vn.ancu.flood;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import vn.ancu.common.HanoiArea;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/flood/reports")
public class CommunityFloodController {
    private static final String VISITOR_HEADER = "X-Flood-Visitor";
    private static final Duration WINDOW = Duration.ofHours(1);
    private final CommunityFloodService service;
    private final boolean trustProxy;
    private final Cache<String, Window> limits = Caffeine.newBuilder()
            .maximumSize(10_000).expireAfterWrite(WINDOW).build();

    public CommunityFloodController(CommunityFloodService service,
                                    @Value("${flood.trust-proxy:false}") boolean trustProxy) {
        this.service = service;
        this.trustProxy = trustProxy;
    }

    @GetMapping
    public ResponseEntity<List<CommunityFloodReport>> nearby(@RequestParam double lat, @RequestParam double lng,
            @RequestHeader(value = VISITOR_HEADER, required = false) UUID visitor) {
        validateArea(lat, lng);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.nearby(lat, lng, visitor));
    }

    @PostMapping
    public ResponseEntity<CommunityFloodReport> create(@Valid @RequestBody NewReport input,
            @RequestHeader(VISITOR_HEADER) UUID visitor, HttpServletRequest request) {
        validateArea(input.lat(), input.lng());
        checkLimit("create", 5, request);
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(service.create(input.lat(), input.lng(), input.severity(), input.depthCm(), visitor));
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<CommunityFloodReport> confirm(@PathVariable long id,
            @RequestHeader(VISITOR_HEADER) UUID visitor, HttpServletRequest request) {
        checkLimit("confirm", 20, request);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.confirm(id, visitor));
    }

    private void checkLimit(String action, int maximum, HttpServletRequest request) {
        // Compose's nginx replaces this header. Standalone installs ignore it by default.
        String forwarded = trustProxy ? request.getHeader("X-Real-IP") : null;
        String address = forwarded != null && !forwarded.isBlank() ? forwarded : request.getRemoteAddr();
        long now = System.nanoTime();
        limits.asMap().compute(action + ":" + address, (key, window) -> {
            if (window == null || now - window.startNanos() >= WINDOW.toNanos()) return new Window(now, 1);
            if (window.count() >= maximum) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau.");
            }
            return new Window(window.startNanos(), window.count() + 1);
        });
    }

    private static void validateArea(double lat, double lng) {
        if (!HanoiArea.contains(lat, lng)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vị trí nằm ngoài vùng bản đồ Hà Nội được hỗ trợ.");
        }
    }

    public record NewReport(@NotNull Double lat, @NotNull Double lng,
                            @NotNull @Min(1) @Max(5) Integer severity,
                            @Min(1) @Max(300) Integer depthCm) {}

    private record Window(long startNanos, int count) {}
}
