package vn.ancu.rental.assistant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import vn.ancu.common.HanoiArea;
import vn.ancu.geocode.GeocodeResultDto;
import vn.ancu.geocode.PhotonClient;
import vn.ancu.routing.RoutingService;
import vn.ancu.routing.ValhallaClient.Point;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static vn.ancu.rental.RentalListings.*;
import static vn.ancu.rental.assistant.RentalRankingService.*;
import static vn.ancu.rental.assistant.RentalExplanationService.Match;

@Service
class RentalSearchService {
    record Result(Criteria criteria, Point target, List<GeocodeResultDto> choices, String answer,
                  int total, List<Match> matches, boolean basic, boolean partial) {}

    private final JdbcClient db;
    private final PhotonClient geocoder;
    private final TravelTimes travel;
    private final RoutingService routing;
    private final RentalRankingService ranking;
    private final RentalExplanationService explanation;
    private final boolean includeGenerated;

    RentalSearchService(JdbcClient db, PhotonClient geocoder, TravelTimes travel, RoutingService routing,
                        RentalRankingService ranking, RentalExplanationService explanation,
                        @Value("${assistant.include-generated}") boolean includeGenerated) {
        this.db=db;
        this.geocoder=geocoder;
        this.travel=travel;
        this.routing=routing;
        this.ranking=ranking;
        this.explanation=explanation;
        this.includeGenerated=includeGenerated;
    }

    Result search(Criteria c, Point target, int offset, String question, boolean basic) {
        if (target!=null && !HanoiArea.contains(target.lat(),target.lon()))
            throw new ResponseStatusException(BAD_REQUEST,"Điểm đến nằm ngoài vùng hỗ trợ.");
        if (question!=null && !question.isBlank())
            return new Result(c,target,List.of(),question,0,List.of(),basic,false);
        if (c.destination()==null) {
            target=null;
            if (c.minutes()!=null || c.radiusM()!=null || c.wants(Criteria.Priority.travel) || c.mode()!=null)
                return new Result(c,null,List.of(),"Bạn muốn đi đến địa chỉ hoặc địa điểm nào?",0,List.of(),basic,false);
        } else if (target==null) {
            var labels = new LinkedHashSet<String>();
            var places = geocoder.search(c.destination()).stream()
                    .filter(p -> HanoiArea.contains(p.lat(),p.lng()))
                    .filter(p -> labels.add(Criteria.fold(p.displayName()))).limit(6).toList();
            if (places.size()!=1) return new Result(c,null,places,places.isEmpty()
                    ? "Chưa tìm được điểm đến. Hãy nhập địa chỉ cụ thể hơn ở Hà Nội."
                    : "Bạn muốn đến địa điểm nào?",0,List.of(),basic,false);
            target = new Point(places.getFirst().lat(),places.getFirst().lng());
        }
        var rows = candidates(c,target);
        if (!c.amenities().isEmpty() && !rows.isEmpty()) {
            nearby(rows,c);
            rows.removeIf(r -> !r.nearEnough(c));
        }
        int limit = offset==0 ? 3 : 5;
        boolean partial=false;
        if (target!=null && c.mode()!=null && !rows.isEmpty()) {
            var estimates = travel.estimate(rows.stream().map(r -> r.origin).toList(),target,c.mode());
            for (var row : rows) row.seconds = estimates.get(row.origin);
            partial = rows.stream().anyMatch(r -> r.seconds==null);
            rows.removeIf(r -> !r.inTime(c));
            ranking.rank(rows,c);
            // Check shortlisted matrix estimates against the same routes used in reports.
            var destination=target;
            var top = rows.stream().filter(r -> r.seconds!=null).limit(3).toList();
            var checks = top.stream().map(row -> CompletableFuture.supplyAsync(() ->
                    routing.route(row.origin.lat(),row.origin.lon(),destination.lat(),destination.lon(),c.mode()))
                    .completeOnTimeout(null, 2, TimeUnit.SECONDS).exceptionally(error -> null)).toList();
            for (int i=0; i<checks.size(); i++) {
                var route = checks.get(i).join();
                if (route!=null) top.get(i).seconds=route.durationS();
                else partial=true;
            }
            rows.removeIf(r -> !r.inTime(c));
        }
        ranking.rank(rows,c);
        var results = new ArrayList<Match>();
        for (int i=offset; i<Math.min(rows.size(),offset+limit); i++)
            results.add(explanation.describe(rows.get(i),i+1,c));
        String answer = rows.isEmpty()
                ? "Chưa có kết quả phù hợp. Bạn có thể bỏ bớt điều kiện hoặc mở rộng khu vực."
                : "Tìm thấy " + rows.size() + " tin phù hợp.";
        if (partial) answer += " Một số tuyến đường chưa tính được. Bạn có thể thử lại.";
        if (c.flood()) answer += " Thông tin ngập chỉ để tham khảo và không tính vào điểm.";
        return new Result(c,target,List.of(),answer,rows.size(),results,basic,partial);
    }

    private List<Candidate> candidates(Criteria c, Point target) {
        String distance = target==null ? "NULL::integer" :
                "ceil(ST_Distance(ST_MakePoint(l.lng,l.lat)::geography,ST_MakePoint(:lon,:lat)::geography))::int";
        String sql = "SELECT " + distance + " AS distance_m, " + LISTING_COLUMNS + """
                WHERE l.available AND (:generated OR l.demo_key IS NULL)
                AND (:kind='' OR l.kind=:kind)
                AND l.rent BETWEEN :minRent AND :maxRent AND l.area BETWEEN :minArea AND :maxArea
                """;
        var query = db.sql(sql).param("generated",includeGenerated).param("kind",Objects.requireNonNullElse(c.kind(),""))
                .param("minRent",Objects.requireNonNullElse(c.minRent(),0L))
                .param("maxRent",Objects.requireNonNullElse(c.maxRent(),Long.MAX_VALUE))
                .param("minArea",Objects.requireNonNullElse(c.minArea(),0d))
                .param("maxArea",Objects.requireNonNullElse(c.maxArea(),1000000d));
        if (target!=null) query=query.param("lon",target.lon()).param("lat",target.lat());
        var matches = new ArrayList<Candidate>();
        query.query((rs,i) -> new Candidate(LISTING_ROW.mapRow(rs,i),c,rs.getObject("distance_m",Integer.class)))
                .list().stream().filter(r -> r.matches(c)).forEach(matches::add);
        return matches;
    }

    private void nearby(List<Candidate> rows, Criteria c) {
        var byId = new HashMap<Long,Candidate>();
        rows.forEach(row -> byId.put(row.item.id(),row));
        db.sql("""
                SELECT l.id,a.category,ceil(min(ST_Distance(a.geom,ST_MakePoint(l.lng,l.lat)::geography))) AS meters
                FROM rental_listing l JOIN amenity a
                ON ST_DWithin(a.geom,ST_MakePoint(l.lng,l.lat)::geography,:radius)
                WHERE l.id IN (:ids) AND a.category IN (:categories)
                GROUP BY l.id, a.category
                """).param("ids",byId.keySet()).param("radius",Objects.requireNonNullElse(c.amenityRadiusM(),2000))
                .param("categories",c.amenities().stream().map(Enum::name).toList())
                .query((rs,i) -> byId.get(rs.getLong("id")).nearby.put(
                        Criteria.Amenity.valueOf(rs.getString("category")),rs.getInt("meters"))).list();
    }
}
