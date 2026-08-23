# ADR-002: Next.js App Router

## Status
Accepted

## Context
The legacy frontend is a React SPA with client-side routing. The spec requires server-rendered read-heavy pages, LCP under 2.5s on mid-tier mobile, and SEO-friendly content. We need a framework that supports server components, streaming, and API routes in one process.

## Decision
Use Next.js with the App Router (React Server Components). All read-heavy pages (feeds, post threads, profiles) are server-rendered. Client components are used only for interactive elements (forms, votes, editors, real-time).

API routes handle mutations and serve as the backend. No separate Express server.

## Consequences
- Server rendering meets LCP targets without a separate SSR layer.
- React Server Components reduce client JS bundle size.
- API routes co-located with the app simplify deployment.
- Trade-off: team must understand the server/client component boundary. Mitigated by strict "use client" discipline and lint rules.
- Trade-off: vendor coupling to Vercel's framework. Mitigated by deploying on any Node.js host; no Vercel-specific features required.
