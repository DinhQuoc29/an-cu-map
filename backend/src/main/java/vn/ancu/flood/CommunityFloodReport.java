package vn.ancu.flood;

import java.time.Instant;

public record CommunityFloodReport(long id, double lat, double lng, int severity, Integer depthCm,
                                   Instant createdAt, Instant expiresAt, int confirmCount,
                                   String status, boolean canConfirm) {}
