# ReverseDocs API

All paths below are mounted under `/api`. JSON request bodies should use `Content-Type: application/json`.

## Access and error conventions

- Registration and login are public.
- Guide retrieval by slug is public.
- Guide creation, analytics, and suggestion operations require `Authorization: Bearer <JWT>`.
- Reader session creation is anonymous. Completing a session and submitting events require the per-session `x-session-token` returned by session creation; a JWT is not required.
- Authentication errors use `{ "message": "..." }`. Other API errors generally use `{ "success": false, "message": "..." }`. Malformed request bodies handled by the global error handler use the latter shape.
- Unknown paths return `404` with `{ "success": false, "message": "Not Found" }`.

## Health

### `GET /api/health`

Checks that the API process is responding.

- Authentication: none.
- Headers: none.
- Body: none.
- Success `200`:

```json
{
  "success": true,
  "message": "ReverseDocs API is running"
}
```

- Errors: no route-specific errors.

## Authentication

### `POST /api/auth/register`

Creates an author account and returns a JWT.

- Authentication: none.
- Headers: JSON content type.
- Body:

```json
{
  "username": "author-name",
  "email": "author@example.test",
  "password": "<password of at least 8 characters>"
}
```

Email is normalized to lowercase. Registration passwords are limited to 72 UTF-8 bytes.

- Success `201`:

```json
{
  "message": "User registered successfully",
  "token": "<JWT>",
  "user": {
    "id": "<user-id>",
    "username": "author-name",
    "email": "author@example.test"
  }
}
```

- Errors: `400` missing or invalid fields; `409` duplicate email or username; `500` unexpected server failure.

### `POST /api/auth/login`

Authenticates an author and returns a JWT.

- Authentication: none.
- Headers: JSON content type.
- Body:

```json
{
  "email": "author@example.test",
  "password": "<password>"
}
```

- Success `200`: `{ "message": "User logged in successfully", "token": "<JWT>", "user": { "id": "...", "username": "...", "email": "..." } }`.
- Errors: `400` missing or invalid fields; `401` invalid credentials; `500` unexpected server failure.

### `GET /api/auth/me`

Returns the authenticated author profile.

- Authentication: JWT required.
- Headers: `Authorization: Bearer <JWT>`.
- Body: none.
- Success `200`: `{ "message": "User profile fetched successfully", "user": { "id": "...", "username": "...", "email": "..." } }`.
- Errors: `401` missing, invalid, expired, or unknown-user token; `500` authentication/database service failure.

## Guides

### `POST /api/guides`

Creates a guide owned by the authenticated author. The slug is generated from the title.

- Authentication: JWT required.
- Headers: `Authorization: Bearer <JWT>` and JSON content type.
- Body:

```json
{
  "title": "Guide title",
  "steps": [
    { "title": "First step", "body": "Step instructions.", "order": 1 }
  ]
}
```

- Success `201`: `{ "success": true, "message": "Guide created successfully", "guide": <created Guide document> }`. The created document includes its author and schema fields; this authoring response differs from the public reader projection.
- Errors: `400` invalid title/steps or duplicate step orders; `401` missing/invalid JWT; `409` slug conflict; `500` unexpected server failure.

### `GET /api/guides/:slug`

Fetches a guide for anonymous readers.

- Authentication: none.
- Headers: none.
- Body: none.
- Success `200`:

```json
{
  "success": true,
  "message": "Guide fetched successfully",
  "guide": {
    "title": "Guide title",
    "slug": "guide-title",
    "version": 1,
    "steps": [
      { "_id": "<step-id>", "title": "First step", "body": "Step instructions.", "order": 1 }
    ]
  }
}
```

The public response includes only the current reader-facing guide fields and step identifiers/content; it does not include `ownerId` or historical versions.

- Errors: `400` invalid slug; `404` guide not found; `500` unexpected server failure.

### `PUT /api/guides/:id`

Updates a guide owned by the authenticated author. Existing step IDs can be included to preserve their identity; steps omitted from the request are removed and steps without an ID are added. The current guide version and steps are appended to version history before the update.

- Authentication: JWT required.
- Headers: `Authorization: Bearer <JWT>` and JSON content type.
- Body:

```json
{
  "title": "Updated guide title",
  "steps": [
    { "_id": "<existing-step-id>", "title": "First step", "body": "Updated instructions.", "order": 1 },
    { "title": "New step", "body": "New instructions.", "order": 2 }
  ]
}
```

- Success `200`: `{ "success": true, "message": "Guide updated successfully", "guide": <updated Guide document> }`.
- Errors: `400` invalid guide ID, title, steps, duplicate order/step ID, or step ID not belonging to the guide; `401` missing/invalid JWT; `403` guide is owned by another user; `404` guide not found; `500` unexpected server failure.

## Anonymous reader sessions

### `POST /api/sessions`

Creates an anonymous session for an existing guide.

- Authentication: none.
- Headers: JSON content type.
- Body: `{ "guideId": "<guide-object-id>" }`.
- Success `201`: `{ "success": true, "message": "Session created successfully.", "session": <Session document>, "sessionToken": "<session capability>" }`.
- Errors: `400` missing/invalid guide ID or body; `404` guide not found; `500` unexpected server failure.

Keep the returned `sessionToken` with that session. It is returned only at creation and is not stored in the session document.

### `PATCH /api/sessions/:id/complete`

Completes the reader session identified by `id`.

- Authentication: session capability required; no JWT.
- Headers: `x-session-token: <sessionToken>`.
- Body: none.
- Success `200`: `{ "success": true, "message": "Session completed successfully.", "session": <updated Session document> }`.
- Errors: `400` invalid session ID; `401` missing or invalid session token; `404` session not found; `409` already completed; `500` unexpected server failure.

## Reader events

### `POST /api/events`

Records a reader interaction for a step belonging to the session’s guide.

- Authentication: session capability required; no JWT.
- Headers: `x-session-token: <sessionToken>` and JSON content type.
- Body:

```json
{
  "sessionId": "<session-id>",
  "stepId": "<step-id>",
  "type": "stuck",
  "errorText": "Optional reader feedback, at most 2000 characters."
}
```

`type` must be `viewed`, `done`, `stuck`, or `error`. `errorText` is optional and may be `null`.

- Success `201`: `{ "success": true, "message": "Event created successfully", "data": <Event document> }`.
- Errors: `400` invalid body, required fields, IDs, event type, or feedback length; `401` missing/invalid session token; `404` session, guide, or step not found; `409` session already completed; `429` session event limit reached; `500` unexpected server failure.

The API limits each session to 250 events. The application checks this before inserting each event; this check is not an atomic counter under concurrent bursts.

## Analytics

### `GET /api/analytics/:id/stats`

Returns analytics for a guide owned by the authenticated author.

- Authentication: JWT required.
- Headers: `Authorization: Bearer <JWT>`.
- Body: none.
- Success `200`:

```json
{
  "success": true,
  "message": "Analytics fetched successfully",
  "analytics": {
    "totalSessions": 0,
    "completedSessions": 0,
    "activeSessions": 0,
    "inactiveSessions": 0,
    "inactiveRate": 0,
    "medianCompletionTime": 0,
    "stepStats": []
  }
}
```

Metric meanings:

- `totalSessions` counts all sessions for the guide.
- `completedSessions` counts sessions whose start/completion timestamps are valid, not in the future, and ordered start-to-completion.
- `activeSessions` and `inactiveSessions` classify the other sessions using the latest valid activity and a 30-minute inactivity threshold. Invalid/future timestamps do not count as activity; an invalid/future start is inactive.
- `inactiveRate` is inactive sessions divided by those not counted as valid completions, as a percentage.
- `medianCompletionTime` is the median duration in minutes across valid completed sessions; it is `0` when none qualify.
- In `stepStats`, `views`, `completed`, and `stuck` are event counts. `interactedSessions` and `stuckSessions` are distinct-session counts. `stuckRate` is stuck sessions divided by interacted sessions. `stepDropOff` counts distinct sessions that viewed a step but did not complete that same step. The legacy `inactiveRate` field in each step statistic is that drop-off percentage.

- Errors: `400` invalid guide ID; `401` missing/invalid JWT; `403` guide not owned by caller; `404` guide not found; `500` unexpected server failure.

## AI suggestions

### `POST /api/guides/:id/suggest`

Generates an AI suggestion for one step using up to 20 most recent `stuck` feedback events for that guide and step.

- Authentication: JWT required; caller must own the guide.
- Headers: `Authorization: Bearer <JWT>` and JSON content type.
- Body: `{ "stepId": "<step-id>" }`.
- Success `201`: `{ "success": true, "message": "AI Suggestion generated successfully", "suggestion": <Suggestion document> }`.
- Errors: `400` missing/invalid guide or step ID; `401` missing/invalid JWT; `403` guide not owned by caller; `404` guide or step not found; `502` Groq failure or invalid AI output; `500` unexpected server failure.

Feedback and guide text are sent to Groq only after common credential/token redaction. These patterns reduce accidental disclosure but cannot detect every possible secret or fully prevent prompt injection.

### `GET /api/guides/:id/suggestions`

Retrieves saved suggestions for a guide owned by the authenticated author. Suggestions are ordered by descending `_id` because the suggestion schema does not define a creation timestamp.

- Authentication: JWT required; caller must own the guide.
- Headers: `Authorization: Bearer <JWT>`.
- Body: none.
- Success `200`: `{ "success": true, "message": "Suggestions fetched successfully", "suggestions": [{ "_id": "...", "guideId": "...", "stepId": "...", "baseVersion": 1, "newBody": "...", "reason": "...", "status": "pending" }] }`. The `suggestions` array is empty when the guide has no saved suggestions.
- Errors: `400` invalid guide ID; `401` missing/invalid JWT; `403` guide not owned by caller; `404` guide not found; `500` unexpected server failure.

### `PATCH /api/guides/suggestion/:id`

Approves or rejects a pending suggestion. Approval updates the step and increments the guide version; rejection leaves guide content unchanged.

- Authentication: JWT required; caller must own the suggestion’s guide.
- Headers: `Authorization: Bearer <JWT>` and JSON content type.
- Body: `{ "status": "approved" }` or `{ "status": "rejected" }`.
- Success `200`: `{ "success": true, "message": "Suggestion approved successfully" | "Suggestion rejected successfully", "suggestion": <updated Suggestion document> }`.
- Errors: `400` invalid ID/status or suggestion already processed; `401` missing/invalid JWT; `403` guide not owned by caller; `404` suggestion, guide, or step not found; `409` guide version conflict; `500` unexpected server/transaction failure.
