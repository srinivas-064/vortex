# ADR-006: PostgreSQL Full-Text Search

## Status
Accepted

## Context
The spec requires search across posts, comments, profiles (pseudonyms), events, and resources with permission filtering. A dedicated search service (Elasticsearch, Meilisearch) adds operational complexity for a campus-scale application.

## Decision
Use PostgreSQL's built-in full-text search (tsvector columns with GIN indexes) combined with pg_trgm for fuzzy/prefix matching. Search queries filter by authorization before returning results.

Implementation:
- Each searchable entity maintains a `search_vector tsvector` column, updated via trigger or on write.
- A `SearchDocument` materialized view or table aggregates cross-entity search with type discrimination.
- Queries use `plainto_tsquery` or `websearch_to_tsquery` with `ts_rank` for relevance.
- pg_trgm GIN index on title/name fields for typo-tolerant prefix search.
- Results are always filtered by the requesting user's authorization before return.

## Consequences
- No additional infrastructure — search scales with the database.
- Sufficient for campus-scale (thousands of users, tens of thousands of posts).
- Trade-off: PostgreSQL FTS is less sophisticated than Elasticsearch for relevance tuning. Acceptable for V1; can migrate to a dedicated search service later if needed.
- Trade-off: search_vector updates add write overhead. Mitigated by async update via triggers.
