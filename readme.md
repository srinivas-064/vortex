# Campus Commons — Production Build Brief

## Instruction AI

Build Campus Commons from this specification. It is an industry-grade, campus-verified community platform inspired by Reddit's community model, not a basic MERN CRUD project, tutorial, or collection of mock screens. Build complete vertical slices with tests, security, operations, and documentation. Do not say "bug-free"; prove quality using validation, automated testing, observability, rollback plans, and release gates.

## 1. Product vision

Campus Commons helps verified students discover, discuss, and organize campus life. It must support department, course, batch, hostel, society, club, interest, and official communities.

Students can:

- join communities and read their rules;
- publish discussions, questions, links, images, polls, events, and resources;
- vote, comment, mention, save, report, search, and subscribe;
- find verified society events, RSVP, join waitlists, and export calendars;
- find trustworthy notes, guides, links, and opportunities;
- receive useful, preference-aware notifications;
- use feature-flagged anonymous posts where policy explicitly allows.

Core product qualities:

1. Campus verification and privacy-aware identity.
2. Clear community governance, scoped roles, moderation queues, appeals, and audit history.
3. Useful discovery, not opaque engagement maximization.
4. Fast and accessible desktop/mobile experience.
5. Controlled anonymity: privacy from peers, not exemption from serious safety policy.
6. Security, observability, performance, documentation, and deployment are requirements, not later polish.

Out of scope for V1: public non-campus accounts, advertising/payments/crypto, random stranger chat, native apps, AI disciplinary decisions, and unapproved university integrations.

## 2. Existing repository audit

The repository currently has:

- client: React, Vite, React Router, Tailwind;
- server: Express, MongoDB/Mongoose, Socket.IO;
- features: blog posts, confessions, society updates, profiles, friendships, chat, OTP auth, uploads;
- Vercel frontend and Render backend deployment configuration.

Important rebuild concerns:

- Plain JavaScript has no end-to-end API/data type safety.
- Backend has no meaningful test suite, migration workflow, CI quality gate, structured validation, rate limits, metrics, traces, or moderation system.
- Authorization must be audited, especially chat/realtime routes and room membership.
- Embedded comments/messages do not scale for pagination, moderation, retention, or indexing.
- OTP/session flow needs consistent secrets, token expiry cleanup, attempt limits, rotation/revocation, and abuse protection.
- Current anonymous content design cannot meet a production privacy model.
- Uploads need signed URLs, scanning, validation, private storage, and authorization.
- In-memory socket state cannot safely scale across replicas.

### Migration decision

Create a clean typed monorepo beside the legacy application. Retain only reviewed assets and valid data. Do not delete legacy folders until the replacement passes release gates and a backup/cutover plan is approved. Do not make incremental Express/Mongo patches the main build strategy.

## 3. Required architecture

Use current stable versions unless a documented incompatibility requires change.

| Layer | Required technology |
| --- | --- |
| Monorepo | pnpm workspaces + Turborepo |
| Web | Next.js App Router, React, TypeScript strict mode |
| UI | Tailwind + accessible repo-owned primitives based on Radix or equivalent |
| Forms/validation | React Hook Form + Zod |
| Client server-state | TanStack Query when client caching/retry/optimism is needed |
| Editor | TipTap, constrained and sanitized schema |
| Canonical database | PostgreSQL 16+ |
| ORM/migrations | Prisma |
| Cache/rate limit/queue | Redis |
| Background work | BullMQ worker |
| Object storage | private S3-compatible store with presigned uploads |
| Search V1 | PostgreSQL full-text search plus pg_trgm |
| Realtime | authenticated Socket.IO/WebSocket with Redis adapter |
| Tests | Vitest, Playwright, axe, Lighthouse CI, k6/Artillery |
| Operations | OpenTelemetry, structured logs, error tracking, metrics |

Start with a modular monolith: one web service and one worker with clear domain modules. Do not introduce microservices.

Repository structure:

    apps/
      web/                 Next.js application
      worker/              queues and scheduled jobs
    packages/
      db/                  Prisma schema, migrations, seeds
      api/                 domain use cases and typed contracts
      ui/                  accessible components and design tokens
      validation/          shared Zod schemas
      config/              shared lint/type/format configuration
      observability/       logs, tracing, metrics
    infra/docker/          local service configuration
    docs/adr/              architecture decisions
    docs/runbooks/         operational procedures

## 4. Roles and server-side authorization

| Role | Scope |
| --- | --- |
| student | Campus content, allowed post/comment/vote/report/RSVP actions |
| verified_society_editor | Content management in assigned verified community |
| community_moderator | Scoped reports, actions, bans, notes |
| community_admin | Community rules, settings, moderators, verification requests |
| platform_safety_admin | Serious safety cases and appeals |
| platform_owner | Minimal break-glass configuration and role management |

Requirements:

- Implement explicit server policies: canReadCommunity, canEditPost, canModerateCommunity, canViewObject.
- UI visibility never grants access.
- Community roles are scoped records, not a role string on User.
- All privileged/moderation actions write immutable audit records: actor, target, reason, timestamp, request ID, and state transition.
- Every mutation has auth, authorization, Zod validation, cookie-session CSRF protection, rate limiting, and idempotency where retry is expected.
- Test every role, private community, ban, cross-user IDOR, direct object URL, and socket room boundary.

## 5. Functional requirements

### Identity and profile

- Campus-domain allowlist is environment configuration, never hard-coded logic.
- Use cryptographically secure, hashed, single-use short-lived verification tokens with per-IP and per-email throttling.
- Use passwordless magic link or secure email/password. Password choice requires Argon2id, reset flow, throttling, session invalidation, and no credentials in logs.
- Use rotating server-side sessions with hashed session material, expiry/revocation, device list, revoke-all, httpOnly/Secure/SameSite cookies. Never use localStorage tokens.
- Support display name, unique handle, avatar, bio, optional department/year/interests, joined communities, saves, privacy and notification preferences.
- Design data export, deletion, pseudonymization, and retention policy before launch.

### Communities

Community types: department, course, batch, residence, society, club, interest, official.

Every community has slug, name, descriptions, icon/banner, visibility (campus, restricted, private), join policy (open, approval required, invite only), rules, allowed content types, posting policy, scoped roles, verification state, pins, related communities, and hot/new/top feed.

Private content must be inaccessible through UI, APIs, search, realtime, predictable IDs, and direct object URLs.

### Posts and discussion

V1 post types: text, link, image gallery, poll, question, resource, event, anonymous text.

- Posts have immutable public ID, community, author/private identity reference, body document, plain-text search projection, type, status, timestamps, score/counts, attachments, tags, and moderation state.
- Use separate Post, Attachment, Tag, Comment, Vote, Save, Mention, and Revision records.
- Votes are unique per user/content with values -1, 0, 1 and transactional counters.
- Comments have parent relation, depth cap, cursor pagination, edit/delete/removal state, votes, reports, saves, mentions, and accepted answer for questions.
- Sanitize editor content at input/output. Enforce strict length, attachment, URL, and nesting limits.
- Server-side link previews must have SSRF protection and graceful fallback.
- Removed content retains policy-appropriate placeholder/reason. Hard delete only through retention policy.

### Feeds, events, resources, notifications, search

- Home = joined communities plus clearly labelled small discovery area. Logged-out users see landing/discovery, not protected content.
- Community = pins then hot/new/top. Hot ranking is documented, explainable, tested time decay with capped vote/comment signals; no opaque engagement system.
- Use cursor pagination for all large feeds/lists/search.
- Events are first-class: organizer, time zone, location, capacity, RSVP deadline, privacy, calendar export, reminders, cancellation, atomic going/interested/waitlisted/not-going state.
- Resources include course/tag metadata, version, license/ownership declaration, scan state, moderation, bookmark/report, curated/verified status.
- Scan/quarantine files before release. Provide copyright and academic-integrity reports.
- Notifications are in-app first and persisted separately from delivery. Worker fan-out must dedupe, respect preferences, retry safely, and be observable.
- Search covers authorized communities, posts, permitted comments, profiles, events, resources with FTS, trigram matching, safe snippets, filters, and permission filtering before results are returned.

### Moderation and anonymous content

Reports cover posts, comments, communities, users, resources. Reasons: spam/scam, harassment/hate, sexual content, privacy/doxxing, self-harm/crisis, threat/violence, academic integrity/copyright, misinformation, rule violation, other.

Build reports through queue, assignment, severity, SLA, notes, actions, user notification, appeal, and audit record. Actions include approve, remove, lock, pin, sensitive warning, request changes, scoped ban, escalate, no action. Reporter identity is never visible to reported user.

Anonymous posting must remain feature-flagged until security/privacy approval:

- no public handle, avatar, email, or predictable cross-post correlation;
- private author association stored separately and encrypted with envelope encryption/KMS where available;
- ordinary community moderators cannot reveal identity;
- serious safety/legal reveal requires dual control, reason code, immutable audit event, and time-bound access;
- no casual reveal button;
- content still follows abuse, harassment, privacy, threat, and self-harm policy.

Do not implement random stranger chat in V1.

## 6. Minimum production data model

Use UUID or ULID public IDs consistently. Use timestamps, foreign keys, unique constraints, check constraints, indexes, status/soft delete as appropriate.

| Domain | Entities |
| --- | --- |
| Identity | User, Credential, EmailVerification, Session, UserPreference, UserBlock, AuditLog |
| Communities | Community, CommunityRule, CommunityMembership, CommunityRole, CommunityInvite, CommunityBan |
| Content | Post, PostAttachment, PostTag, Comment, Vote, Save, Mention, ContentRevision |
| Events | Event, EventRsvp, EventReminder, EventCheckIn |
| Resources | Resource, ResourceVersion, ResourceAttachment, ResourceCourse, FileObject |
| Safety | Report, ModerationCase, ModerationAction, Appeal, AnonymousIdentity, SafetyAccessGrant |
| Notifications | Notification, NotificationDelivery, NotificationPreference, OutboxEvent |
| Search | SearchDocument or maintained FTS projection |

Use database transactions for votes, capacity/waitlist movement, role changes, moderation action, and security-sensitive multi-table changes. Use an outbox pattern: canonical data and OutboxEvent commit together; worker effects are idempotent.

## 7. Security, privacy, performance, accessibility

Mandatory security:

- HTTPS, HSTS, CSP/security headers, clickjacking, MIME, and referrer protections.
- CSRF protection for cookie writes; origin checks alone are not sufficient.
- Redis rate limits for auth, OTP, content, upload, report, search, and socket paths.
- Input validation, output encoding, rich-text sanitization, parameterized access, redirect allowlist, SSRF protection.
- Presigned private upload flow with signature/MIME/size/count checks, scanning/quarantine, transforms, and authorization.
- Do not log passwords, OTPs, tokens, cookies, auth headers, email bodies, raw sensitive reports, or anonymous identity mapping.
- Dependency scans, SAST, secret scans, encrypted backups, PITR, restore drills, and secret rotation process.

Performance targets:

| Metric | Target |
| --- | --- |
| LCP | 2.5 seconds or lower at p75 on mid-tier mobile/4G |
| INP | 200 ms or lower at p75 |
| CLS | 0.1 or lower at p75 |
| Core read | 300 ms or lower at p95 excluding network |
| Mutation | 500 ms or lower at p95 where practical |
| Availability | 99.9% monthly for core reads/auth |

Server-render read-heavy pages; cache only safe non-private reads; eliminate N+1 queries; index hot queries; select minimal data; split client JS; use responsive image sizes and lazy loading. Redis/email/storage/search/realtime failure must not corrupt canonical writes.

Meet WCAG 2.2 AA: semantic HTML, keyboard-only operation, visible focus, dialog focus management, labels/errors/live messaging, contrast, reduced motion, zoom, and non-color-only states.

## 8. Required routes

    /(landing)                    campus value and discovery
    /home                         authenticated feed
    /c/[communitySlug]            community feed/rules/about
    /c/[communitySlug]/submit     contextual composer
    /post/[postId]/[slug]         thread
    /events and /events/[id]      calendar, details, RSVP
    /resources and /resources/[id]
    /search and /communities
    /u/[handle]
    /settings/*
    /notifications
    /moderation
    /admin/safety
    /auth/*

Every route needs responsive loading, error, empty, offline/retry, removed, locked, not-found, and permission-denied states.

## 9. Quality, testing, operations

Required verification:

- Vitest unit/domain/schema/ranking/policy tests.
- Integration tests with disposable PostgreSQL and Redis.
- Playwright production-mode E2E including mobile viewport.
- axe and manual keyboard/screen-reader smoke tests.
- Lighthouse CI/Web Vitals budgets and k6/Artillery load tests.
- dependency, secret, and static security scans.

Test authentication/session lifecycle, no account enumeration, all authorization/IDOR paths, sanitization, concurrent votes, capacity races, report-to-appeal flow, anonymous reveal denial/approval audit, upload abuse, notification retry/dedupe, socket access/reconnect, and external dependency failures.

Initial coverage target: 80% domain code and 90%+ authorization, moderation, anonymity, ranking. CI fails on format/lint/type/migration/test/build/security/accessibility/performance regressions.

Before pilot, deliver redacted structured logging, tracing, error tracking, dashboards/alerts, and runbooks for deployment/rollback, migrations, restore, secret rotation, provider outages, queue recovery, abuse surge, serious safety escalation, and security incidents.

## 10. Delivery plan

### Phase 0: foundation

Scaffold workspace, strict TypeScript, Docker local services, validated environment config, CI, design system, logs/error tracking, health/readiness endpoints, ADRs, seed/test utilities.

### Phase 1: identity and communities

Build secure auth/sessions, profile/privacy, directory, memberships, roles, rules, policy authorization, audit logs, accessible shell.

### Phase 2: discussion core

Build post/editor/attachments, comments, votes, saves, feeds, ranking, search, notifications, complete error states.

### Phase 3: moderation and anonymity

Build reports, queue, actions, appeal, dashboard, audit. Keep anonymous content disabled until reviewed.

### Phase 4: events/resources/discovery

Build event RSVP/waitlist/calendar/reminders, resource scan/moderation, fuller search, worker/outbox resilience.

### Phase 5: pilot hardening

Complete performance/a11y/security review, load test, dashboard/alert/runbook readiness, backup restore, staging rehearsal, controlled pilot.

## 11. Required documentation and release gate

Create README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, env example, Product, Architecture, Security, Moderation, Privacy, API, Testing, Operations, ADRs, and incident runbooks. Every migration must include indexes, backfill, rollout, recovery, and rollback notes using expand/contract procedure.

Only describe the product as production-ready when:

- all tests, lint, type, build, security, performance, and accessibility gates pass;
- migration/rollback and backup restore are rehearsed;
- dashboards, alerts, runbooks, error tracking, owners, privacy review, and threat model are complete;
- moderation policy/escalation contacts are approved by actual owners;
- pilot capacity has passed load testing;
- no secrets, mock production data, raw PII logging, or unaudited staff access remain;
- staging smoke test and controlled rollout complete.

## 12. First task for GPT-5.6 Max

Do not build all screens first.

1. Audit legacy folders and document retained assets/data migration approach.
2. Write ADRs for modular monolith, Next.js, PostgreSQL/Prisma, sessions, uploads, search, realtime, and anonymous content.
3. Scaffold the pnpm/Turborepo workspace without deleting legacy app.
4. Add Docker dependencies, root scripts, env validation, lint/format/type/test tooling, CI, minimal Next shell, health/readiness endpoints.
5. Add Prisma baseline for User, Session, Community, CommunityMembership, CommunityRole, AuditLog only.
6. Build one complete vertical slice: secure auth plus authorized community read, accessible UI, tests, and documentation.
7. After each phase report files changed, decisions, commands/results, test coverage, limitations, next slice, and exact approval needed.

Never write "security later." If policy, credentials, or ownership is missing, stop behind a safe interface/feature flag and state exactly what decision is required.
# Campus Commons — Production Build Brief

## Instruction 

Build Campus Commons from this specification. It is an industry-grade, campus-verified community platform inspired by Reddit's community model, not a basic MERN CRUD project, tutorial, or collection of mock screens. Build complete vertical slices with tests, security, operations, and documentation. Do not say "bug-free"; prove quality using validation, automated testing, observability, rollback plans, and release gates.

## 1. Product vision

Campus Commons helps verified students discuss and discover campus life under anonymous public identities. It is a single campus-wide platform with a few broad sections, not a directory of separate department, course, hostel, batch, or club communities.

Students can:

- browse broad sections such as Campus Feed, Confessions, Questions, Discussions, Resources, Events, and Society & Clubs;
- publish discussions, questions, links, images, polls, events, and resources;
- vote, comment, mention, save, report, search, and subscribe;
- find verified society events, RSVP, join waitlists, and export calendars;
- find trustworthy notes, guides, links, and opportunities;
- receive useful, preference-aware notifications;
- post and comment using their generated anonymous public name; Confessions may use an even less linkable per-post alias.

Core product qualities:

1. Campus verification is private; public profiles use generated anonymous names.
2. Clear platform governance, moderation queues, appeals, and audit history.
3. Useful discovery, not opaque engagement maximization.
4. Fast and accessible desktop/mobile experience.
5. Controlled anonymity: privacy from peers, not exemption from serious safety policy.
6. Security, observability, performance, documentation, and deployment are requirements, not later polish.

Out of scope for V1: public non-campus accounts, advertising/payments/crypto, random stranger chat, native apps, AI disciplinary decisions, and unapproved university integrations.

## 2. Existing repository audit

The repository currently has:

- client: React, Vite, React Router, Tailwind;
- server: Express, MongoDB/Mongoose, Socket.IO;
- features: blog posts, confessions, society updates, profiles, friendships, chat, OTP auth, uploads;
- Vercel frontend and Render backend deployment configuration.

Important rebuild concerns:

- Plain JavaScript has no end-to-end API/data type safety.
- Backend has no meaningful test suite, migration workflow, CI quality gate, structured validation, rate limits, metrics, traces, or moderation system.
- Authorization must be audited, especially chat/realtime routes and room membership.
- Embedded comments/messages do not scale for pagination, moderation, retention, or indexing.
- OTP/session flow needs consistent secrets, token expiry cleanup, attempt limits, rotation/revocation, and abuse protection.
- Current anonymous content design cannot meet a production privacy model.
- Uploads need signed URLs, scanning, validation, private storage, and authorization.
- In-memory socket state cannot safely scale across replicas.

### Migration decision

Create a clean typed monorepo beside the legacy application. Retain only reviewed assets and valid data. Do not delete legacy folders until the replacement passes release gates and a backup/cutover plan is approved. Do not make incremental Express/Mongo patches the main build strategy.

## 3. Required architecture

Use current stable versions unless a documented incompatibility requires change.

| Layer | Required technology |
| --- | --- |
| Monorepo | pnpm workspaces + Turborepo |
| Web | Next.js App Router, React, TypeScript strict mode |
| UI | Tailwind + accessible repo-owned primitives based on Radix or equivalent |
| Forms/validation | React Hook Form + Zod |
| Client server-state | TanStack Query when client caching/retry/optimism is needed |
| Editor | TipTap, constrained and sanitized schema |
| Canonical database | PostgreSQL 16+ |
| ORM/migrations | Prisma |
| Cache/rate limit/queue | Redis |
| Background work | BullMQ worker |
| Object storage | private S3-compatible store with presigned uploads |
| Search V1 | PostgreSQL full-text search plus pg_trgm |
| Realtime | authenticated Socket.IO/WebSocket with Redis adapter |
| Tests | Vitest, Playwright, axe, Lighthouse CI, k6/Artillery |
| Operations | OpenTelemetry, structured logs, error tracking, metrics |

Start with a modular monolith: one web service and one worker with clear domain modules. Do not introduce microservices.

Repository structure:

    apps/
      web/                 Next.js application
      worker/              queues and scheduled jobs
    packages/
      db/                  Prisma schema, migrations, seeds
      api/                 domain use cases and typed contracts
      ui/                  accessible components and design tokens
      validation/          shared Zod schemas
      config/              shared lint/type/format configuration
      observability/       logs, tracing, metrics
    infra/docker/          local service configuration
    docs/adr/              architecture decisions
    docs/runbooks/         operational procedures

## 4. Roles and server-side authorization

| Role | Scope |
| --- | --- |
| student | Campus content, allowed post/comment/vote/report/RSVP actions under a pseudonym |
| verified_society_editor | Create verified announcements/events in the Society & Clubs section |
| moderator | Reports, actions, bans, and notes across the platform or assigned section |
| platform_admin | Platform rules, settings, moderator assignments, and society verification |
| platform_safety_admin | Serious safety cases and appeals |
| platform_owner | Minimal break-glass configuration and role management |

Requirements:

- Implement explicit server policies: canReadCampus, canEditPost, canModerate, canPublishSocietyUpdate, canViewObject.
- UI visibility never grants access.
- Public identity is a generated pseudonym. Keep verified email/account identity private and separate from public user data.
- All privileged/moderation actions write immutable audit records: actor, target, reason, timestamp, request ID, and state transition.
- Every mutation has auth, authorization, Zod validation, cookie-session CSRF protection, rate limiting, and idempotency where retry is expected.
- Test every role, anonymous-identity boundary, ban, cross-user IDOR, direct object URL, and socket room boundary.

## 5. Functional requirements

### Identity and profile

- Campus-domain allowlist is environment configuration, never hard-coded logic.
- Use cryptographically secure, hashed, single-use short-lived verification tokens with per-IP and per-email throttling.
- Use passwordless magic link or secure email/password. Password choice requires Argon2id, reset flow, throttling, session invalidation, and no credentials in logs.
- Use rotating server-side sessions with hashed session material, expiry/revocation, device list, revoke-all, httpOnly/Secure/SameSite cookies. Never use localStorage tokens.
- Give each account a unique randomly generated public pseudonym, such as BlueComet482 or QuietMango917. Users must not choose a real name as their public identity. Do not expose campus email, verified name, enrollment data, department, batch, hostel, or contact information to other users.
- Support optional anonymous avatar, bio with strict privacy limits, saves, content history, and notification preferences. Do not create public real-name profiles.
- Design data export, deletion, pseudonymization, and retention policy before launch.

### Sections, not micro-communities

Build one campus platform with these broad top-level sections:

1. Campus Feed: useful campus-wide posts.
2. Confessions: anonymous personal posts with stricter safety controls.
3. Questions & Help: academics, campus life, advice, lost-and-found, practical help.
4. Discussions: opinions, debates, culture, memes, and general conversation.
5. Resources: notes, guides, links, opportunities, and useful student information.
6. Events: campus calendar and RSVP.
7. Society & Clubs: a single curated section for verified society/club announcements and events.

Use tags and filters, not separate communities for every department, course, hostel, batch, or individual society/club. Society and club editors can publish only through the verified Society & Clubs workflow. Platform moderators govern sections; do not build a user-created-community system in V1.

### Posts and discussion

V1 post types: text, link, image gallery, poll, question, resource, event, confession.

- Posts have immutable public ID, section, author/private identity reference, body document, plain-text search projection, type, status, timestamps, score/counts, attachments, tags, and moderation state.
- Use separate Post, Attachment, Tag, Comment, Vote, Save, Mention, and Revision records.
- Votes are unique per user/content with values -1, 0, 1 and transactional counters.
- Comments have parent relation, depth cap, cursor pagination, edit/delete/removal state, votes, reports, saves, mentions, and accepted answer for questions.
- Sanitize editor content at input/output. Enforce strict length, attachment, URL, and nesting limits.
- Server-side link previews must have SSRF protection and graceful fallback.
- Removed content retains policy-appropriate placeholder/reason. Hard delete only through retention policy.

### Feeds, events, resources, notifications, search

- Home = Campus Feed with section filters and a clearly labelled small discovery area. Logged-out users see landing/discovery, not protected content.
- Section feed = pins then hot/new/top. Hot ranking is documented, explainable, tested time decay with capped vote/comment signals; no opaque engagement system.
- Use cursor pagination for all large feeds/lists/search.
- Events are first-class: organizer, time zone, location, capacity, RSVP deadline, privacy, calendar export, reminders, cancellation, atomic going/interested/waitlisted/not-going state.
- Resources include course/tag metadata, version, license/ownership declaration, scan state, moderation, bookmark/report, curated/verified status.
- Scan/quarantine files before release. Provide copyright and academic-integrity reports.
- Notifications are in-app first and persisted separately from delivery. Worker fan-out must dedupe, respect preferences, retry safely, and be observable.
- Search covers authorized sections, posts, permitted comments, public pseudonyms, events, resources with FTS, trigram matching, safe snippets, filters, and permission filtering before results are returned.

### Moderation and anonymous identity

Reports cover posts, comments, public pseudonyms, and resources. Reasons: spam/scam, harassment/hate, sexual content, privacy/doxxing, self-harm/crisis, threat/violence, academic integrity/copyright, misinformation, rule violation, other.

Build reports through queue, assignment, severity, SLA, notes, actions, user notification, appeal, and audit record. Actions include approve, remove, lock, pin, sensitive warning, request changes, scoped ban, escalate, no action. Reporter identity is never visible to reported user.

All normal content is published under the account's generated pseudonym. Confessions may use a new per-post alias to make posts harder to link together. In both cases:

- never display real name, campus email, enrollment information, phone number, department, batch, hostel, or contact details;
- public account/profile data is separate from verified account identity; the private association is encrypted with envelope encryption/KMS where available;
- moderators cannot reveal identity;
- serious safety/legal reveal requires dual control, reason code, immutable audit event, and time-bound access;
- no casual reveal button;
- content still follows abuse, harassment, privacy, threat, and self-harm policy.

Do not implement random stranger chat in V1.

## 6. Minimum production data model

Use UUID or ULID public IDs consistently. Use timestamps, foreign keys, unique constraints, check constraints, indexes, status/soft delete as appropriate.

| Domain | Entities |
| --- | --- |
| Identity | User, Credential, EmailVerification, Session, UserPreference, UserBlock, AuditLog |
| Platform/sections | Section, SectionRule, SocietyVerification, ModeratorAssignment, UserBan |
| Content | Post, PostAttachment, PostTag, Comment, Vote, Save, Mention, ContentRevision |
| Events | Event, EventRsvp, EventReminder, EventCheckIn |
| Resources | Resource, ResourceVersion, ResourceAttachment, ResourceCourse, FileObject |
| Safety | Report, ModerationCase, ModerationAction, Appeal, AnonymousIdentity, SafetyAccessGrant |
| Notifications | Notification, NotificationDelivery, NotificationPreference, OutboxEvent |
| Search | SearchDocument or maintained FTS projection |

Use database transactions for votes, capacity/waitlist movement, role changes, moderation action, and security-sensitive multi-table changes. Use an outbox pattern: canonical data and OutboxEvent commit together; worker effects are idempotent.

## 7. Security, privacy, performance, accessibility

Mandatory security:

- HTTPS, HSTS, CSP/security headers, clickjacking, MIME, and referrer protections.
- CSRF protection for cookie writes; origin checks alone are not sufficient.
- Redis rate limits for auth, OTP, content, upload, report, search, and socket paths.
- Input validation, output encoding, rich-text sanitization, parameterized access, redirect allowlist, SSRF protection.
- Presigned private upload flow with signature/MIME/size/count checks, scanning/quarantine, transforms, and authorization.
- Do not log passwords, OTPs, tokens, cookies, auth headers, email bodies, raw sensitive reports, or anonymous identity mapping.
- Dependency scans, SAST, secret scans, encrypted backups, PITR, restore drills, and secret rotation process.

Performance targets:

| Metric | Target |
| --- | --- |
| LCP | 2.5 seconds or lower at p75 on mid-tier mobile/4G |
| INP | 200 ms or lower at p75 |
| CLS | 0.1 or lower at p75 |
| Core read | 300 ms or lower at p95 excluding network |
| Mutation | 500 ms or lower at p95 where practical |
| Availability | 99.9% monthly for core reads/auth |

Server-render read-heavy pages; cache only safe non-private reads; eliminate N+1 queries; index hot queries; select minimal data; split client JS; use responsive image sizes and lazy loading. Redis/email/storage/search/realtime failure must not corrupt canonical writes.

Meet WCAG 2.2 AA: semantic HTML, keyboard-only operation, visible focus, dialog focus management, labels/errors/live messaging, contrast, reduced motion, zoom, and non-color-only states.

## 8. Required routes

    /(landing)                    campus value and discovery
    /home                         authenticated feed
    /section/[sectionSlug]        broad section feed and rules
    /submit                       section-aware composer
    /post/[postId]/[slug]         thread
    /events and /events/[id]      calendar, details, RSVP
    /resources and /resources/[id]
    /search and /sections
    /u/[handle]
    /settings/*
    /notifications
    /moderation
    /admin/safety
    /auth/*

Every route needs responsive loading, error, empty, offline/retry, removed, locked, not-found, and permission-denied states.

## 9. Quality, testing, operations

Required verification:

- Vitest unit/domain/schema/ranking/policy tests.
- Integration tests with disposable PostgreSQL and Redis.
- Playwright production-mode E2E including mobile viewport.
- axe and manual keyboard/screen-reader smoke tests.
- Lighthouse CI/Web Vitals budgets and k6/Artillery load tests.
- dependency, secret, and static security scans.

Test authentication/session lifecycle, no account enumeration, all authorization/IDOR paths, sanitization, concurrent votes, capacity races, report-to-appeal flow, anonymous reveal denial/approval audit, upload abuse, notification retry/dedupe, socket access/reconnect, and external dependency failures.

Initial coverage target: 80% domain code and 90%+ authorization, moderation, anonymity, ranking. CI fails on format/lint/type/migration/test/build/security/accessibility/performance regressions.

Before pilot, deliver redacted structured logging, tracing, error tracking, dashboards/alerts, and runbooks for deployment/rollback, migrations, restore, secret rotation, provider outages, queue recovery, abuse surge, serious safety escalation, and security incidents.

## 10. Delivery plan

### Phase 0: foundation

Scaffold workspace, strict TypeScript, Docker local services, validated environment config, CI, design system, logs/error tracking, health/readiness endpoints, ADRs, seed/test utilities.

### Phase 1: anonymous identity and platform sections

Build secure auth/sessions, private account identity, generated public pseudonyms, sections, rules, moderator/editor roles, authorization, audit logs, accessible shell.

### Phase 2: discussion core

Build post/editor/attachments, comments, votes, saves, feeds, ranking, search, notifications, complete error states.

### Phase 3: moderation and anonymous identity

Build reports, queue, actions, appeal, dashboard, audit, and the private identity boundary. The Confessions per-post alias must not launch until privacy/security review is approved.

### Phase 4: events/resources/discovery

Build event RSVP/waitlist/calendar/reminders, resource scan/moderation, fuller search, worker/outbox resilience.

### Phase 5: pilot hardening

Complete performance/a11y/security review, load test, dashboard/alert/runbook readiness, backup restore, staging rehearsal, controlled pilot.

## 11. Required documentation and release gate

Create README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, env example, Product, Architecture, Security, Moderation, Privacy, API, Testing, Operations, ADRs, and incident runbooks. Every migration must include indexes, backfill, rollout, recovery, and rollback notes using expand/contract procedure.

Only describe the product as production-ready when:

- all tests, lint, type, build, security, performance, and accessibility gates pass;
- migration/rollback and backup restore are rehearsed;
- dashboards, alerts, runbooks, error tracking, owners, privacy review, and threat model are complete;
- moderation policy/escalation contacts are approved by actual owners;
- pilot capacity has passed load testing;
- no secrets, mock production data, raw PII logging, or unaudited staff access remain;
- staging smoke test and controlled rollout complete.

## 12. First task for AI

Do not build all screens first.

1. Audit legacy folders and document retained assets/data migration approach.
2. Write ADRs for modular monolith, Next.js, PostgreSQL/Prisma, sessions, uploads, search, realtime, and anonymous content.
3. Scaffold the pnpm/Turborepo workspace without deleting legacy app.
4. Add Docker dependencies, root scripts, env validation, lint/format/type/test tooling, CI, minimal Next shell, health/readiness endpoints.
5. Add Prisma baseline for User, PublicPseudonym, Session, Section, ModeratorAssignment, SocietyVerification, AuditLog only.
6. Build one complete vertical slice: secure campus auth, generated anonymous name, and authorized Campus Feed read, with accessible UI, tests, and documentation.
7. After each phase report files changed, decisions, commands/results, test coverage, limitations, next slice, and exact approval needed.

Never write "security later." If policy, credentials, or ownership is missing, stop behind a safe interface/feature flag and state exactly what decision is required.
