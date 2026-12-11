package vn.ancu.geocode;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.util.List;

/**
 * REST controller proxy for the place/address geocoder.
 * GET /api/geocode?q=...
 */
@RestController
@RequestMapping("/api/geocode")
public class GeocodeController {

    private final PhotonClient client;

    public GeocodeController(PhotonClient client) {
        this.client = client;
    }

    @GetMapping
    public ResponseEntity<List<GeocodeResultDto>> search(
            @RequestParam(required = false, defaultValue = "") String q
    ) {
        return ResponseEntity.ok(client.search(q));
    }

    @GetMapping("/reverse")
    public Mono<ResponseEntity<ReverseAddress>> reverse(@RequestParam double lat, @RequestParam double lng) {
        if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tọa độ không hợp lệ.");
        }

        return client.reverse(lat, lng)
                .map(name -> ResponseEntity.ok(new ReverseAddress(name)))
                .defaultIfEmpty(ResponseEntity.noContent().build())
                .onErrorMap(ex -> new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Chưa tra được địa chỉ từ nguồn dữ liệu.", ex));
    }

    public record ReverseAddress(String displayName) {}
}

