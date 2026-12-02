package vn.ancu.flood;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import vn.ancu.common.HanoiArea;
import vn.ancu.flood.model.FloodModelAssessment;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/v1/flood")
public class FloodPublicController {
    private final FloodService service;

    public FloodPublicController(FloodService service) {
        this.service = service;
    }

    @GetMapping("/assessment")
    public ResponseEntity<FloodRiskResponseDto> assessment(@RequestParam double lat, @RequestParam double lng) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(assessPoint(lat, lng));
    }

    @GetMapping("/alerts")
    public ResponseEntity<AlertsResponse> alerts(@RequestParam double lat, @RequestParam double lng) {
        var result = assessPoint(lat, lng);
        var model = result.model();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new AlertsResponse(
                model.version(), model.availability(), Instant.now(), result.radiusM(), model.alerts()));
    }

    private FloodRiskResponseDto assessPoint(double lat, double lng) {
        if (!HanoiArea.contains(lat, lng)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vị trí nằm ngoài vùng bản đồ Hà Nội được hỗ trợ.");
        }
        return service.calcRisk(lat, lng);
    }

    public record AlertsResponse(String version, FloodModelAssessment.Availability availability,
                                 Instant checkedAt, double communityRadiusM, List<FloodModelAssessment.Alert> alerts) {}
}
