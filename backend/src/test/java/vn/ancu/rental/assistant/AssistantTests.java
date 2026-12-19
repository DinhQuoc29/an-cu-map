package vn.ancu.rental.assistant;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.client.reactive.MockClientHttpRequest;
import org.springframework.web.reactive.function.client.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.*;

class AssistantTests {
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
    void responsesRequestIsSingleStructuredAndContainsOnlySearchContext() throws Exception {
        var json = new ObjectMapper();
        var previous = BasicParser.parse("Phòng trọ dưới 5 triệu",null).criteria();
        var answer = BasicParser.parse("có ban công",previous);
        String response = json.writeValueAsString(Map.of("status","completed","output", List.of(
                Map.of("type","reasoning"),Map.of("type","message","content",List.of(
                        Map.of("type","output_text","text",json.writeValueAsString(answer)))))));
        var calls = new AtomicInteger();
        var requestBody = new AtomicReference<String>();
        var builder = WebClient.builder().exchangeFunction(request -> {
            assertThat(request.url().toString()).isEqualTo("https://api.openai.com/v1/responses");
            assertThat(request.headers().getFirst("Authorization")).isEqualTo("Bearer test");
            var capture = new MockClientHttpRequest(request.method(),request.url());
            return request.writeTo(capture,ExchangeStrategies.withDefaults())
                    .then(Mono.defer(capture::getBodyAsString)).map(body -> {
                        requestBody.set(body);
                        return ClientResponse.create(HttpStatus.OK).header("Content-Type","application/json")
                                .body(calls.incrementAndGet()==1 ? response : "{\"status\":\"incomplete\"}").build();
                    });
        });
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var ai = new OpenAiClient(builder,json,factory.getValidator(),"test","gpt-5.4-mini");
            assertThat(ai.parse("Có ban công, 0901234567",previous)).isEqualTo(answer);
            var body = json.readTree(requestBody.get());
            assertThat(body.get("store").asBoolean()).isFalse();
            assertThat(body.at("/text/format/strict").asBoolean()).isTrue();
            assertThat(body.get("input").asText()).contains("5000000").doesNotContain("0901234567","phone","displayName");
            assertThat(calls.get()).isOne();
            assertThatThrownBy(()->ai.parse("Phòng",null)).isInstanceOf(ResponseStatusException.class);
            assertThat(calls.get()).isEqualTo(2);
        }
    }
}
