# ADR-005: Presigned Upload Flow

## Status
Accepted

## Context
The legacy application uploads files directly through the Express server to Cloudinary, accepting base64-encoded images up to 10MB in JSON bodies. This consumes server memory, has no file validation, no scanning, and no access control on stored files.

## Decision
Use a presigned upload flow with an S3-compatible object store (Supabase Storage or any S3-compatible provider):

1. Client requests an upload URL from the API, providing filename, MIME type, and size.
2. Server validates: authenticated user, allowed MIME type, size within limits, rate limit not exceeded, upload quota not exhausted.
3. Server generates a presigned PUT URL with a short TTL (5 minutes) and a unique object key.
4. Client uploads directly to storage using the presigned URL.
5. Client confirms upload completion to the API with the object key.
6. Server verifies the object exists, records it as a FileObject with status `pending_scan`.
7. Worker job scans/quarantines the file, then sets status to `available` or `rejected`.
8. Files are served through signed read URLs with short TTL — no public bucket access.

## Consequences
- Server never handles file bytes — reduces memory pressure and attack surface.
- Files are scanned before being served to other users.
- All stored files require authorization to access.
- Trade-off: more complex client flow. Mitigated by a shared upload hook/component.
- Trade-off: scanning adds latency before files are visible. Acceptable for safety.
