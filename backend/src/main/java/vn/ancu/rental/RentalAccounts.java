package vn.ancu.rental;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/rentals/account")
class RentalAccounts {
    record User(long id, String username, String displayName, String role) {}
    record Credentials(
            @NotNull @Pattern(regexp = "[a-zA-Z0-9._-]{4,40}", message = "Tên đăng nhập cần 4–40 ký tự không dấu.") String username,
            @NotBlank @Size(min = 8, max = 72, message = "Mật khẩu cần ít nhất 8 ký tự.") String password) {
        String login() { return username.toLowerCase(Locale.ROOT); }
    }
    record Registration(@NotNull @Valid Credentials credentials,
                        @NotBlank @Size(max = 100) String displayName,
                        @NotNull @Pattern(regexp = "OWNER|MANAGER") String role) {}

    private final JdbcClient db;
    private final RentalAccess access;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(11);
    private final String dummy = passwords.encode(java.util.UUID.randomUUID().toString());

    RentalAccounts(JdbcClient db, RentalAccess access) {
        this.db = db;
        this.access = access;
    }

    @GetMapping
    User current(HttpServletRequest request) {
        var session = request.getSession(false);
        return session == null ? null : (User) session.getAttribute("publisher");
    }

    long requireId(HttpServletRequest request) {
        User user = current(request);
        if (user == null) throw new ResponseStatusException(UNAUTHORIZED, "Vui lòng đăng nhập lại.");
        return user.id();
    }

    private void check(Credentials c, HttpServletRequest request) {
        if (c.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(BAD_REQUEST, "Mật khẩu vượt quá 72 byte.");
        }
        access.limit("login:" + c.login(), 12);
        access.limit("client:" + request.getRemoteAddr(), 100);
    }

    private User start(User user, HttpServletRequest request) {
        logout(request);
        request.getSession().setAttribute("publisher", user);
        return user;
    }

    @PostMapping("/register")
    User register(@Valid @RequestBody Registration data, HttpServletRequest request) {
        var c = data.credentials();
        check(c, request);
        User user = db.sql("""
                INSERT INTO rental_account(username,password_hash,display_name,role)
                VALUES (?,?,?,?) ON CONFLICT (username) DO NOTHING
                RETURNING id,username,display_name,role
                """).params(c.login(), passwords.encode(c.password()), data.displayName().strip(), data.role())
                .query(User.class).optional()
                .orElseThrow(() -> new ResponseStatusException(CONFLICT, "Tên đăng nhập đã được sử dụng."));
        return start(user, request);
    }

    @PostMapping("/login")
    User login(@Valid @RequestBody Credentials c, HttpServletRequest request) {
        check(c, request);
        record Login(long id, String username, String displayName, String role, String passwordHash) {}
        var row = db.sql("SELECT * FROM rental_account WHERE username=?").param(c.login())
                .query(Login.class).optional();
        if (!passwords.matches(c.password(), row.map(Login::passwordHash).orElse(dummy)) || row.isEmpty()) {
            throw new ResponseStatusException(UNAUTHORIZED, "Tên đăng nhập hoặc mật khẩu không đúng.");
        }
        var a = row.get();
        return start(new User(a.id(), a.username(), a.displayName(), a.role()), request);
    }

    @PostMapping("/logout")
    void logout(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
    }
}
