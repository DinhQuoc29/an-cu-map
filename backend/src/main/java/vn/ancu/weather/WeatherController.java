package vn.ancu.weather;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;
import vn.ancu.common.DataField;

@RestController
@RequestMapping("/api/weather")
@Validated
public class WeatherController {
    private final CurrentWeatherClient client;

    public WeatherController(CurrentWeatherClient client) {
        this.client = client;
    }

    @GetMapping("/current")
    public Mono<ResponseEntity<DataField<Double>>> currentTemperature(
            @RequestParam @DecimalMin("-90.0") @DecimalMax("90.0") double lat,
            @RequestParam @DecimalMin("-180.0") @DecimalMax("180.0") double lng) {
        return client.fetchTemperature(lat, lng)
                .map(data -> ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data))
                .defaultIfEmpty(ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build());
    }
}
