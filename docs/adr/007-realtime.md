# ADR-007: Authenticated WebSocket with Redis Adapter

## Status
Accepted

## Context
The legacy application uses Socket.IO with in-memory state for random chat matching. In-memory state cannot survive restarts or scale across replicas. The new platform needs real-time notifications and live updates, not random stranger chat (out of scope for V1).

## Decision
Use Socket.IO with the Redis adapter for real-time features:

- Live notifications (new replies, mentions, votes on your content).
- Live feed updates (new posts in a section you're viewing).
- Presence indicators (optional, V2).

Authentication: Socket.IO middleware validates the session cookie (same as HTTP routes). Unauthorized connections are rejected. Room membership is server-controlled — clients cannot join arbitrary rooms.

Redis adapter enables horizontal scaling: events published on one server instance are delivered to clients connected to any instance.

## Consequences
- Real-time features enhance UX without polling.
- Redis adapter supports multiple server instances.
- Trade-off: WebSocket connections consume server resources. Mitigated by connection limits and idle timeouts.
- Random stranger chat is explicitly not built. The socket system serves notifications and live updates only.
