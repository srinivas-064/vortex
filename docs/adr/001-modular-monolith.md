# ADR-001: Modular Monolith Architecture

## Status
Accepted

## Context
The legacy application is a plain JavaScript Express + MongoDB backend with a separate React/Vite frontend. It has no test suite, no type safety, no structured validation, and tightly coupled features. We need an architecture that supports production-grade quality gates while remaining operationally simple for a small team.

## Decision
Adopt a modular monolith: one Next.js web application and one BullMQ worker process, organized as a pnpm + Turborepo workspace with shared packages for database, validation, API logic, UI components, configuration, and observability.

Domain logic lives in `packages/api` as pure typed functions with explicit dependencies. The web app and worker import these — they do not contain business logic themselves.

## Consequences
- Single deployment unit per service reduces operational complexity.
- Shared packages enforce type boundaries between domains without network overhead.
- Turborepo caches builds and tests per package, keeping CI fast.
- If a domain later needs independent scaling, it can be extracted because the package boundary already exists.
- Trade-off: all domains share a process — a crash in one affects all. Mitigated by structured error handling and health checks.
