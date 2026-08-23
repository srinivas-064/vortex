# ADR-008: Anonymous Public Identity Model

## Status
Accepted

## Context
Campus Commons requires that verified students interact publicly under generated pseudonyms. Real identity (campus email, name, department, batch) must never be exposed to other users. The Confessions section may use per-post aliases for additional unlinkability. Moderation must still function, and serious safety/legal cases require a controlled identity reveal process.

## Decision

### Public pseudonyms
Every account receives a randomly generated, unique public pseudonym at signup (e.g., "BlueComet482", "QuietMango917"). This is their permanent public identity. Users cannot choose a real name. The pseudonym is stored in a `PublicPseudonym` table linked to the `User` table.

### Private identity separation
- The `User` table stores verified identity: email, credential references, account status.
- The `PublicPseudonym` table stores public-facing data: pseudonym, avatar, bio.
- API responses for public contexts only include pseudonym data — never email, real name, or enrollment info.
- Foreign keys from Post/Comment to User exist but are never exposed in public API responses; public responses join through PublicPseudonym.

### Confession aliases
Posts in the Confessions section may use a per-post alias stored in an `AnonymousIdentity` table. The alias is a separate random name generated for that post only. The mapping from alias to user is encrypted at rest. This feature is disabled by default (feature flag) until privacy/security review.

### Identity reveal
- Ordinary moderators cannot reveal identity behind any pseudonym.
- Reveal requires: platform_safety_admin role, a second approver (dual control), a reason code from a fixed enum, and creates an immutable `SafetyAccessGrant` audit record.
- Access is time-bound (configurable, default 24 hours).
- No casual "reveal" button exists in any UI.

## Consequences
- Students participate freely without fear of peer identification.
- Moderation functions normally — moderators act on content and pseudonyms, not real identities.
- Safety/legal processes have a controlled, audited path to real identity.
- Trade-off: pseudonym-to-user mapping must be protected as sensitive data. Mitigated by encryption, access controls, and audit logging.
- Trade-off: per-post aliases in Confessions add complexity. Mitigated by feature flag — disabled until reviewed.
