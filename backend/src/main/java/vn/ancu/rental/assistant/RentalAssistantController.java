package vn.ancu.rental.assistant;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import vn.ancu.rental.RentalAccess;
import vn.ancu.routing.ValhallaClient.Point;
import java.util.Objects;

import static org.springframework.http.HttpStatus.*;
import static vn.ancu.rental.assistant.RentalSearchService.Result;

@RestController
@RequestMapping("/api/rentals/assistant")
class RentalAssistantController {
    record Chat(@NotBlank @Size(max=1000) String message, @Valid Criteria previous, Point target) {}
    record Search(@NotNull @Valid Criteria criteria, Point target, @Min(0) @Max(100000) int offset) {}

    private final RentalAccess access;
    private final LocalAiClient ai;
    private final RentalSearchService search;
    private final Validator validator;
    private final boolean enabled;

    RentalAssistantController(RentalAccess access, LocalAiClient ai, RentalSearchService search,
                              Validator validator, @Value("${assistant.enabled}") boolean enabled) {
        this.access=access;
        this.ai=ai;
        this.search=search;
        this.validator=validator;
        this.enabled=enabled;
    }

    record Status(boolean enabled, boolean basic, String engine) {}
    @GetMapping("/status")
    Status status() { return new Status(enabled,!ai.configured(),"ollama"); }

    private void check() {
        if (!enabled) throw new ResponseStatusException(SERVICE_UNAVAILABLE,"An Cư AI đang tắt.");
    }

    @PostMapping("/chat")
    Result chat(@Valid @RequestBody Chat chat, HttpServletRequest request) {
        check();
        access.limit("assistant:"+request.getRemoteAddr(),20);
        var intent = ai.parse(chat.message(),chat.previous());
        var c=intent.criteria();
        if (!validator.validate(c).isEmpty())
            throw new ResponseStatusException(BAD_REQUEST,"Hãy kiểm tra lại giá, diện tích hoặc thời gian.");
        Point point = chat.previous()!=null && Objects.equals(chat.previous().destination(),c.destination())
                ? chat.target() : null;
        return search.search(c,point,0,intent.question(),intent.basic());
    }

    @PostMapping("/search")
    Result search(@Valid @RequestBody Search query, HttpServletRequest request) {
        check();
        access.limit("assistant-search:"+request.getRemoteAddr(),100);
        return search.search(query.criteria(),query.target(),query.offset(),null,!ai.configured());
    }
}
