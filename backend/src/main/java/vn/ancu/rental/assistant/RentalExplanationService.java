package vn.ancu.rental.assistant;

import org.springframework.stereotype.Service;
import vn.ancu.flood.FloodService;
import vn.ancu.flood.model.FloodModelAssessment.Alert;
import vn.ancu.rental.RentalListings.Listing;
import java.util.*;
import static vn.ancu.rental.assistant.Criteria.*;
import static vn.ancu.rental.assistant.RentalRankingService.*;

@Service
class RentalExplanationService {
    record Match(Listing listing, int rank, int score, List<String> reasons, List<String> limitations,
                 Integer distanceM, Integer durationS, boolean idealOnly, Map<Amenity,Integer> nearby,
                 Integer floodCount, List<Alert> alerts) {}
    private final FloodService flood;

    RentalExplanationService(FloodService flood) { this.flood=flood; }

    Match describe(Candidate row, int rank, Criteria c) {
        var item = row.item;
        var reasons = new ArrayList<String>();
        var limitations = new ArrayList<String>();
        if (c.maxRent()!=null && item.rent()<c.maxRent())
            reasons.add("Thấp hơn ngân sách " + String.format(Locale.forLanguageTag("vi-VN"),"%,d đ/tháng",c.maxRent()-item.rent()));
        else if (c.minRent()!=null || c.maxRent()!=null)
            reasons.add("Giá trong khoảng tìm kiếm");
        else if (c.wants(Priority.price)) reasons.add("Ưu tiên giá thấp");
        if (c.district()!=null) reasons.add("Đúng khu vực tìm kiếm");
        if (c.minArea()!=null || c.maxArea()!=null) reasons.add("Đáp ứng diện tích yêu cầu");
        else if (c.wants(Priority.area)) reasons.add("Ưu tiên diện tích lớn");
        for (var f : requested(c)) {
            if (row.features.contains(f)) reasons.add("Có " + f.label);
            else limitations.add("Chưa thấy thông tin về " + f.label);
        }
        if (row.distance!=null) {
            if (c.mode()==null) reasons.add("Cách điểm đến " + row.distance + " m theo đường thẳng");
            else if (row.seconds==null) limitations.add("Chưa tính được thời gian đi");
            else reasons.add("Đến nơi trong khoảng " + Math.round(row.seconds/60.0) + " phút");
        }
        for (var a : c.amenities()) {
            if (row.nearby.containsKey(a)) reasons.add("Cách " + a.label + " " + row.nearby.get(a) + " m");
            else limitations.add("Chưa tìm thấy " + a.label + " trong 2 km");
        }
        if (reasons.isEmpty()) reasons.add("Phù hợp với bộ lọc hiện tại");
        Integer count = null;
        List<Alert> alerts = List.of();
        try {
            var risk = flood.calcRisk(item.lat(), item.lng());
            count = risk.nearbyPointsCount();
            if (risk.model()!=null) alerts = risk.model().alerts();
        } catch (RuntimeException unavailable) {
            limitations.add("Chưa tra được thông tin ngập");
        }
        return new Match(item,rank,(int)Math.round(row.score),reasons,limitations,
                row.distance,row.seconds,true,row.nearby,count,alerts);
    }
}
