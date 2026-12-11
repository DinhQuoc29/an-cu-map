package vn.ancu.airquality;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import vn.ancu.common.DataField;

public record CurrentAirQualityDto(
        @JsonUnwrapped DataField<Long> aqi,
        DataField<Double> pm10
) {}
