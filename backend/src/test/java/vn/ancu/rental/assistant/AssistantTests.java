package vn.ancu.rental.assistant;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.client.reactive.MockClientHttpRequest;
import org.springframework.web.reactive.function.client.*;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.ArrayList;
import java.util.Map;
import java.math.BigDecimal;
import java.time.Instant;
import vn.ancu.rental.RentalListings.Listing;
import vn.ancu.rental.assistant.RentalRankingService.Candidate;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.*;

class AssistantTests {
    @Test
    void groundsAddedFeaturesAndKeepsUnchangedPriorities() throws Exception {
        var json = new ObjectMapper();
        var previous = json.readValue("""
          {"kind":"ROOM","maxRent":4500000,"below":true,"priorities":["price"]}
          """,Criteria.class);
        var inferred = json.readValue("""
          {"kind":"ROOM","maxRent":4500000,"below":true,"minArea":25,
           "required":["balcony"],"amenities":["hospital"],"priorities":["area"]}
          """,Criteria.class);
        var result = LocalCriteriaGuard.grounded("Thêm ban công và trên 25m2",previous,inferred);
        assertThat(result.above()).isTrue();
        assertThat(result.amenities()).isEmpty();
        assertThat(result.priorities()).containsExactly(Criteria.Priority.price);
        assertThat(result.required()).containsExactly(Criteria.Feature.balcony);
        var removed = LocalCriteriaGuard.grounded("Bỏ yêu cầu ban công",result,result);
        assertThat(removed.required()).isEmpty();
        assertThat(removed.priorities()).containsExactly(Criteria.Priority.price);
    }

    @Test
    void travelPreferenceReordersMatchesAndMissingTimesNeverPassAHardLimit() throws Exception {
        var json = new ObjectMapper();
        Criteria c = json.readValue("""
            {"maxRent":5000000,"destination":"School","minutes":15,"under":true}
            """, Criteria.class);
        var cheap = new Candidate(listing(1,3000000),c,4000);
        var close = new Candidate(listing(2,4000000),c,500);
        assertThat(cheap.inTime(c)).isFalse();
        cheap.seconds=900;
        assertThat(cheap.inTime(c)).isFalse();
        cheap.seconds=899;
        close.seconds=180;
        var results = new ArrayList<>(List.of(cheap,close));
        var ranking = new RentalRankingService();
        ranking.rank(results,c);
        assertThat(results.getFirst()).isSameAs(cheap);
        var preferred = json.readValue("""
            {"maxRent":5000000,"destination":"School","minutes":15,"priorities":["travel"]}
            """, Criteria.class);
        ranking.rank(results,preferred);
        assertThat(results.getFirst()).isSameAs(close);
        assertThat(Math.round(close.score)).isEqualTo(63);
    }

    private Listing listing(long id,long rent) {
        return new Listing(id,"Title","ROOM","Hà Nội",21.03,105.85,rent,BigDecimal.TEN,
                "","",true,Instant.EPOCH,"Test","OWNER",new Long[0],false);
    }

    @Test
    void updatesOnlyRequestedCriteriaWithoutKey() {
        var first = BasicParser.parse("Phòng trọ dưới 5tr, đi làm tại Cầu Giấy dưới 20 phút",null).criteria();
        assertThat(first.destination()).isEqualTo("Cầu Giấy");
        assertThat(first.maxRent()).isEqualTo(5000000);
        assertThat(first.under()).isTrue();
        var next = BasicParser.parse("tăng lên 6 triệu, có máy giặt",first).criteria();
        assertThat(next.maxRent()).isEqualTo(6000000);
        assertThat(next.below()).isFalse();
        assertThat(next.minutes()).isEqualTo(20);
        assertThat(next.required()).containsExactly(Criteria.Feature.washer);
}

    @Test
    void localRequestUsesSchemaNoTokenAndFallsBackOnIncompleteOutput() throws Exception {
        var json = new ObjectMapper();
        var previous = BasicParser.parse("Phòng trọ dưới 5 triệu",null).criteria();
        var answer = BasicParser.parse("có ban công",previous);
        String response = json.writeValueAsString(Map.of("done",true,"done_reason","stop",
                "message",Map.of("content",json.writeValueAsString(answer))));
        var calls = new AtomicInteger();
        var requestBody = new AtomicReference<String>();
        var builder = WebClient.builder().exchangeFunction(request -> {
            assertThat(request.url().getHost()).isEqualTo("127.0.0.1");
            assertThat(request.headers().getFirst("Authorization")).isNull();
            if (request.url().getPath().equals("/api/tags"))
                return Mono.just(ClientResponse.create(HttpStatus.OK).header("Content-Type","application/json")
                        .body("{\"models\":[{\"name\":\"qwen3:1.7b\"}]}").build());
            assertThat(request.url().getPath()).isEqualTo("/api/chat");
            var capture = new MockClientHttpRequest(request.method(),request.url());
            return request.writeTo(capture,ExchangeStrategies.withDefaults())
                    .then(Mono.defer(capture::getBodyAsString)).map(body -> {
                        requestBody.set(body);
                        return ClientResponse.create(HttpStatus.OK).header("Content-Type","application/json")
                                .body(calls.incrementAndGet()==1 ? response : "{\"done\":false}").build();
                    });
        });
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var ai = new LocalAiClient(builder,json,factory.getValidator(),"http://127.0.0.1:11434","qwen3:1.7b");
            var found = ai.parse("Có ban công",previous);
            assertThat(found.criteria()).isEqualTo(answer.criteria());
            assertThat(found.basic()).isFalse();
            var body = json.readTree(requestBody.get());
            assertThat(body.get("think").asBoolean()).isFalse();
            assertThat(body.get("stream").asBoolean()).isFalse();
            assertThat(body.at("/format/additionalProperties").asBoolean()).isFalse();
            assertThat(body.path("messages").get(body.path("messages").size()-1).path("content").asText()).contains("5000000")
                    .doesNotContain("phone","displayName");
            assertThat(calls.get()).isOne();
            var fallback = ai.parse("Phòng trọ dưới 4 triệu",null);
            assertThat(fallback.basic()).isTrue();
            assertThat(fallback.criteria().maxRent()).isEqualTo(4000000);
            assertThat(calls.get()).isEqualTo(2);
        }
    }

    @Test
    void blocksExternalUrlsAndCloudModels() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            for (String url : List.of("https://ollama.com","http://example.com","http://127.0.0.1@evil.com"))
                assertThatThrownBy(()->new LocalAiClient(WebClient.builder(),new ObjectMapper(),validator,url,"qwen3:1.7b"))
                        .isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(()->new LocalAiClient(WebClient.builder(),new ObjectMapper(),validator,
                    "http://localhost:11434","gpt-oss:120b-cloud")).isInstanceOf(IllegalArgumentException.class);
        }
    }
}
