package vn.ancu.rental;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RentalAccess extends OncePerRequestFilter {
    private final Cache<String, AtomicInteger> attempts = Caffeine.newBuilder()
            .maximumSize(10000).expireAfterWrite(Duration.ofMinutes(5)).build();

    public void limit(String key, int max) {
        if (attempts.get(key, ignored -> new AtomicInteger()).incrementAndGet() > max) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Quá nhiều yêu cầu. Vui lòng thử lại sau vài phút.");
        }
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (request.getServletPath().startsWith("/api/rentals")) {
            response.setHeader("Cache-Control", "private, no-store");
            // Require a non-simple header on writes, including multipart requests.
            if (!request.getMethod().equals("GET") && (!"1".equals(request.getHeader("X-AnCu-Request"))
                    || "cross-site".equals(request.getHeader("Sec-Fetch-Site")))) {
                response.setStatus(403);
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
