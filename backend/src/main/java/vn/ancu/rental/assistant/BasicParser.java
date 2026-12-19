package vn.ancu.rental.assistant;

import java.util.*;
import java.util.regex.Pattern;
import static vn.ancu.rental.assistant.Criteria.*;

/** Limited, explicitly labelled keyword search for installations without an API key. */
final class BasicParser {
    private static final Pattern RENT = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(?:triệu|trieu|tr\\b)",Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern AREA = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*m(?:²|2)");
    private static final Pattern TIME = Pattern.compile("(\\d+) (?:phut|p)\\b");
    private static final Pattern PLACE = Pattern.compile(
            "(?:^| )(gan|den|tai|o) (?:quan |phuong )?(.+?)(?= (?:duoi |tren |toi da |trong |it nhat |gia |co |uu tien |di |bang |va |tu |gan |den |\\d+ phut)|$)");

    static LocalAiClient.Interpretation parse(String message, Criteria old) {
        var c = old == null ? new Criteria(null,null,null,null,false,null,false,null,null,null,null,
                false,null,null,null,null,null,null,false) : old;
        String input = " " + fold(message) + " ";
        String kind = c.kind(), district = c.district(), dest = c.destination(), mode = c.mode();
        boolean found = false;
        if (input.contains(" phong tro ") || input.replace(" phong kham "," ").contains(" phong ")) { kind="ROOM"; found=true; }
        if (input.contains(" can ho ") || input.contains(" chung cu ")) { kind="APARTMENT"; found=true; }
        if (input.contains(" nha nguyen can ")) { kind="HOUSE"; found=true; }
        var budget = c.maxRent();
        var area = c.minArea();
        var minutes = c.minutes();
        boolean below = c.below(), above = c.above(), under = c.under();
        var price = RENT.matcher(message);
        if (price.find()) {
            budget = Math.round(Double.parseDouble(price.group(1).replace(',','.')) * 1e6);
            below = fold(message.substring(0,price.start())).endsWith("duoi");
            found=true;
        }
        var size = AREA.matcher(message.toLowerCase(Locale.ROOT));
        if (size.find()) {
            area = Double.parseDouble(size.group(1).replace(',','.'));
            above = fold(message.substring(0,size.start())).endsWith("tren");
            found=true;
        }
        var time = TIME.matcher(input);
        if (time.find() && time.group(1).length() <= 3) {
            minutes = Integer.valueOf(time.group(1));
            under = input.substring(0,time.start()).endsWith("duoi ");
            found=true;
        }
        if (input.contains(" xe may ")) mode="motor_scooter";
        if (input.contains(" xe dap ")) mode="bicycle";
        if (input.contains(" di bo ")) mode="pedestrian";
        if (input.contains(" o to ")) mode="auto";
        var amenities = new LinkedHashSet<>(c.amenities());
        for (var a : Amenity.values()) {
            if (input.contains(" "+fold(a.label)+" ")) { amenities.add(a); found=true; }
        }
        var place = PLACE.matcher(input.strip());
        while (place.find()) {
            String value = place.group(2).strip();
            if (value.equals("to") || value.equals("nha") || value.equals("nhat")
                    || amenities.stream().anyMatch(a -> value.equals(fold(a.label)))) continue;
            if (Set.of("o","tai").contains(place.group(1)) && !input.contains(" di lam ") && !input.contains(" di hoc ")) district = value;
            else dest = switch (value) {
                case "bach khoa","dai hoc bach khoa" -> "Đại học Bách Khoa Hà Nội";
                case "cau giay" -> "Cầu Giấy";
                default -> value;
            };
            found=true;
        }
        var required = new LinkedHashSet<>(c.required());
        var preferred = new LinkedHashSet<>(c.preferred());
        var priorities = new LinkedHashSet<>(c.priorities());
        for (var feature : Feature.values()) {
            if (feature.matches(input)) {
                if (input.contains(" uu tien ")) preferred.add(feature);
                else required.add(feature);
                found=true;
            }
        }
        if (input.contains(" re ")) { priorities.add(Priority.price); found=true; }
        if (input.contains(" rong ")) { priorities.add(Priority.area); found=true; }
        if (input.contains(" gan nhat ") || input.contains(" nhanh nhat ")) { priorities.add(Priority.travel); found=true; }
        if (!found && (c.minutes()!=null || c.destination()!=null) && message.length()<=120
                && Objects.equals(c.mode(),mode) && !input.contains(" ngap ")) {
            dest = message.strip();
            found = true;
        }
        var next = new Criteria(kind,district,c.minRent(),budget,below,area,above,c.maxArea(),dest,mode,
                minutes,under,c.radiusM(),List.copyOf(amenities),c.amenityRadiusM(),List.copyOf(required),
                List.copyOf(preferred),List.copyOf(priorities),c.flood() || input.contains(" ngap "));
        return new LocalAiClient.Interpretation(next,found || !next.equals(c) ? null
                : "Thử nhập loại nhà, giá theo triệu hoặc diện tích, ví dụ “phòng trọ dưới 4 triệu”.");
    }
}
