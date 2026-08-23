# ADR-003: PostgreSQL + Prisma

## Status
Accepted

## Context
The legacy application uses MongoDB with Mongoose. The data model has relational patterns (users, posts, comments, votes, memberships, roles) that MongoDB handles poorly — embedded comments don't paginate, no foreign key integrity, no transactional safety for votes/RSVP/moderation actions.

## Decision
Use PostgreSQL 16+ as the canonical database, managed via Prisma ORM with its migration system. Prisma generates a typed client from the schema, providing end-to-end type safety from database to API to frontend.

Database hosted on Supabase (managed PostgreSQL). Migrations managed by Prisma, not Supabase migrations — Prisma owns the schema, Supabase provides the infrastructure.

## Consequences
- Relational model with foreign keys, constraints, and transactions ensures data integrity.
- Prisma's typed client eliminates a class of runtime errors.
- PostgreSQL full-text search (tsvector + pg_trgm) handles search without an external service in V1.
- Prisma migrations are version-controlled and support expand/contract deployment.
- Trade-off: Prisma adds a query abstraction layer. For complex queries, raw SQL via `prisma.$queryRaw` is available.
- Trade-off: schema changes require migration files. Mitigated by Prisma's migration tooling and CI checks.
