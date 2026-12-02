package vn.ancu.routing;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import vn.ancu.common.HanoiArea;

@RestController
@Validated
@RequestMapping("/api/routing")
public class IsochroneController {
    private final ValhallaClient client;

    public IsochroneController(ValhallaClient client) {
        this.client = client;
    }

    @GetMapping("/isochrone")
    public ResponseEntity<JsonNode> isochrone(@RequestParam double lat, @RequestParam double lng,
            @RequestParam(defaultValue = "motor_scooter") @Pattern(regexp = "motor_scooter|auto|bicycle|pedestrian") String mode) {
        if (!HanoiArea.contains(lat, lng)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vị trí nằm ngoài vùng bản đồ Hà Nội được hỗ trợ.");
        }
        JsonNode contours = client.isochrone(lat, lng, mode).block();
        if (contours == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa tính được vùng di chuyển tại vị trí này.");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(contours);
    }
}
