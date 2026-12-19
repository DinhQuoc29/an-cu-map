package vn.ancu.rental.assistant;

import java.util.*;
import java.util.regex.Pattern;
import static vn.ancu.rental.assistant.Criteria.*;

/** Keep a small local model from adding unrelated amenities or losing earlier preferences. */
final class LocalCriteriaGuard {
    private static final Pattern AREA = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*m(?:²|2)");
    private LocalCriteriaGuard() {}

    static Criteria grounded(String message, Criteria previous, Criteria inferred) {
        String text = " "+fold(message)+" ";
        Criteria old = previous==null ? new Criteria(null,null,null,null,false,null,false,null,null,null,
                null,false,null,null,null,null,null,null,false) : previous;
        var amenities = new LinkedHashSet<>(old.amenities());
        boolean remove = text.contains(" bo ") || text.contains(" khong can ") || text.contains(" khong yeu cau ");
        for (var a : Amenity.values()) {
            if (text.contains(" "+fold(a.label)+" ")) {
                if (remove) amenities.remove(a);
                else amenities.add(a);
            }
        }
        // Recognize a few everyday synonyms while avoiding additions unrelated to the last question.
        var required = new LinkedHashSet<>(old.required());
        var preferred = new LinkedHashSet<>(old.preferred());
        for (var f : Feature.values()) {
            if (f.terms.stream().noneMatch(term -> text.contains(" "+term+" "))) continue;
            required.remove(f);
            preferred.remove(f);
            if (!remove && f.matches(text)) {
                if (inferred.preferred().contains(f)) preferred.add(f);
                else if (inferred.required().contains(f)) required.add(f);
            }
        }
        var priorities = new LinkedHashSet<>(old.priorities());
        if (text.contains(" uu tien ") || text.contains(" nhat ") || text.contains(" thich ")) {
            for (var p : inferred.priorities()) {
                boolean mentioned = switch (p) {
                    case price -> text.contains(" gia ") || text.contains(" re ") || text.contains(" ngan sach ");
                    case area -> text.contains(" rong ") || text.contains(" dien tich ");
                    case travel -> text.contains(" gan ") || text.contains(" di ") || text.contains(" nhanh ");
                    case amenities -> !amenities.isEmpty();
                    case features -> !preferred.isEmpty();
                };
                if (mentioned) {
                    if (remove) priorities.remove(p);
                    else priorities.add(p);
                }
            }
        }
        Double minArea=inferred.minArea();
        boolean above=inferred.above();
        var area = AREA.matcher(message.toLowerCase(Locale.ROOT));
        if (area.find() && Objects.equals(minArea,Double.valueOf(area.group(1).replace(',','.'))))
            above=fold(message.substring(0,area.start())).endsWith("tren");
        else if (Objects.equals(minArea,old.minArea())) above=old.above();
        if (remove && (text.contains(" dien tich ") || text.contains(" m2 "))) { minArea=null; above=false; }

        return new Criteria(inferred.kind(),inferred.district(),inferred.minRent(),inferred.maxRent(),
                inferred.below(),minArea,above,inferred.maxArea(),inferred.destination(),inferred.mode(),
                inferred.minutes(),inferred.under(),inferred.radiusM(),List.copyOf(amenities),
                inferred.amenityRadiusM(),List.copyOf(required),List.copyOf(preferred),
                List.copyOf(priorities),inferred.flood() && (old.flood() || text.contains(" ngap ")));
    }
}
