package vn.ancu.rental.assistant;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import java.net.URI;
import org.springframework.core.io.ClassPathResource;
import java.io.IOException;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.Semaphore;

@Service
class LocalAiClient {
    record Interpretation(Criteria criteria, String question, boolean basic) {
        Interpretation(Criteria criteria,String question) { this(criteria,question,false); }
    }
    private final WebClient client;
    private final ObjectMapper json;
    private final Validator validator;
    private final String model;
    private final List<Map<String,String>> demonstrations;
    private final Semaphore running = new Semaphore(1);
    private volatile long checked;
    private volatile boolean available;

    LocalAiClient(WebClient.Builder builder, ObjectMapper json, Validator validator,
                  @Value("${assistant.local-url}") String url,
                  @Value("${assistant.model}") String model) {
        URI address = URI.create(url);
        if (!"http".equals(address.getScheme())
                || !Set.of("127.0.0.1","localhost","::1","[::1]","host.docker.internal","ollama").contains(address.getHost())
                || address.getUserInfo()!=null || address.getQuery()!=null || address.getFragment()!=null)
            throw new IllegalArgumentException("Ollama URL must point to a local HTTP service");
        if (!model.matches("[a-zA-Z0-9._:/-]+") || model.toLowerCase(Locale.ROOT).contains("cloud"))
            throw new IllegalArgumentException("Only local model names are supported");
        this.client = builder.clone().baseUrl(url).build();
        this.json = json;
        this.validator = validator;
        this.model = model;
        try (var stream = new ClassPathResource("assistant/local-intent-messages.json").getInputStream()) {
            demonstrations = json.readValue(stream,new com.fasterxml.jackson.core.type.TypeReference<>() {});
        } catch (IOException error) {
            throw new IllegalStateException("Local extraction examples are missing",error);
        }
    }

    boolean configured() {
        if (System.nanoTime()-checked < Duration.ofSeconds(10).toNanos()) return available;
        try {
            JsonNode tags = client.get().uri("/api/tags").retrieve().bodyToMono(JsonNode.class)
                    .block(Duration.ofSeconds(2));
            available = false;
            if (tags!=null) for (var tag : tags.path("models"))
                if (model.equals(tag.path("name").asText()) || model.equals(tag.path("model").asText()))
                    available = true;
        } catch (Exception unavailable) {
            available = false;
        }
        checked = System.nanoTime();
        return available;
    }

    Interpretation parse(String message, Criteria previous) {
        if (!configured() || !running.tryAcquire()) return basic(message,previous);
        try {
            String input = json.writeValueAsString(Map.of(
                    "message",message,"previous",previous==null ? json.nullNode() : json.valueToTree(previous)));
            var messages = new ArrayList<>(demonstrations);
            messages.add(Map.of("role","user","content",input));
            JsonNode response = client.post().uri("/api/chat")
                    .bodyValue(Map.of("model",model, "think",false, "stream",false,
                            "keep_alive","5m", "format",schema(),
                            "options",Map.of("temperature",0,"num_ctx",4096,"num_predict",850),
                            "messages",messages))
                    .retrieve().bodyToMono(JsonNode.class).block(Duration.ofSeconds(50));
            if (response!=null && response.path("done").asBoolean()
                    && !"length".equals(response.path("done_reason").asText())) {
                var intent = json.readValue(response.path("message").path("content").asText(),Interpretation.class);
                if (intent.criteria()!=null && validator.validate(intent.criteria()).isEmpty()
                        && (intent.question()==null || intent.question().length()<=400))
                    return new Interpretation(LocalCriteriaGuard.grounded(message,previous,intent.criteria()),intent.question(),false);
            }
        } catch (Exception ignored) {
            // Use deterministic keyword search when the local service is unavailable or returns invalid data.
            available = false;
            checked = System.nanoTime();
        } finally {
            running.release();
        }
        return basic(message,previous);
    }

    private Interpretation basic(String message,Criteria previous) {
        var intent = BasicParser.parse(message,previous);
        return new Interpretation(intent.criteria(),intent.question(),true);
    }

    private static Map<String,Object> object(Map<String,?> properties) {
        return Map.of("type","object", "properties",properties, "required",properties.keySet(),
                "additionalProperties", false);
    }

    private static Map<String,Object> choices(Object[] values) {
        return Map.of("type","array","items",Map.of("type","string","enum",values));
    }

    private static Object nullableEnum(String... options) {
        return Map.of("anyOf",List.of(Map.of("type","string","enum",options),Map.of("type","null")));
    }

    static Map<String,Object> schema() {
        var fields = new LinkedHashMap<String,Object>();
        fields.put("kind",nullableEnum("ROOM","APARTMENT","HOUSE"));
        fields.put("mode",nullableEnum("motor_scooter","auto","pedestrian","bicycle"));
        for (String s : List.of("district","destination")) fields.put(s,Map.of("type",List.of("string","null")));
        for (String s : List.of("minArea","maxArea")) fields.put(s,Map.of("type",List.of("number","null")));
        for (String s : List.of("minRent","maxRent","radiusM","minutes","amenityRadiusM"))
            fields.put(s,Map.of("type",List.of("integer","null")));
        for (String s : List.of("below","above","under","flood")) fields.put(s,Map.of("type","boolean"));
        fields.put("amenities",choices(Criteria.Amenity.values()));
        fields.put("required",choices(Criteria.Feature.values()));
        fields.put("preferred",choices(Criteria.Feature.values()));
        fields.put("priorities",choices(Criteria.Priority.values()));
        return object(Map.of("criteria",object(fields), "question",Map.of("type",List.of("string","null"))));
    }
}
