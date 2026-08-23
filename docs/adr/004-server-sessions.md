# ADR-004: Server-Side Sessions

## Status
Accepted

## Context
The legacy application uses stateless JWTs stored in httpOnly cookies. JWTs cannot be revoked without a blocklist (defeating the "stateless" benefit), encode user data that can become stale, and expose claims to anyone who intercepts the token.

## Decision
Use server-side sessions stored in PostgreSQL with a hashed session token in an httpOnly, Secure, SameSite=Lax cookie.

Session records include: id, userId, tokenHash (SHA-256 of the session token), userAgent, ipAddress, createdAt, expiresAt, revokedAt. The raw token is never stored.

Features:
- Session rotation: issue a new token on sensitive actions (login, password change).
- Device list: users can see and revoke active sessions.
- Revoke-all: invalidate all sessions for a user.
- Expiry: sessions expire after a configurable TTL (default 30 days), with sliding window refresh.
- CSRF: double-submit cookie pattern with a separate CSRF token validated on mutations.

## Consequences
- Sessions can be instantly revoked (logout, password reset, ban).
- No sensitive claims in the cookie — just an opaque token.
- Trade-off: every authenticated request hits the database. Mitigated by Redis session cache with short TTL and database fallback.
- Trade-off: session table grows. Mitigated by periodic cleanup of expired sessions via worker job.
