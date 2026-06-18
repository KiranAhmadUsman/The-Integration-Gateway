# Integration Gateway

Local PostgreSQL + NestJS implementation of the partner integration gateway. Partners register for an API key, submit multipart jobs, poll status, receive signed webhooks, and download generated PDF reports through expiring signed tokens.

## Stack

Backend:

- Node.js + TypeScript
- NestJS
- PostgreSQL running locally through Docker Compose
- TypeORM
- Redis + BullMQ
- Multer multipart uploads
- PDFKit report generation
- Axios webhook delivery
- class-validator DTO validation
- API key authentication

Frontend:

- React + Vite + TypeScript
- Tailwind CSS
- Axios
- React Router

## Local Services

Docker Compose starts both Postgres and Redis:

```bash
cd backend
docker compose up -d postgres redis
```

Postgres defaults:

```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=integration_gateway
REDIS_HOST=localhost
REDIS_PORT=6379
API_BASE_URL=http://localhost:3000
DOWNLOAD_TOKEN_SECRET=change_me
WEBHOOK_SIGNING_SECRET=change_me
STORAGE_ENCRYPTION_SECRET=change_me
STORAGE_ROOT=./storage
```

## Run Backend

```bash
cd backend
cp .env.example .env
docker compose up -d postgres redis
npm install
npm run start:dev
```

For local development, TypeORM `synchronize` is enabled unless `NODE_ENV=production`. In production, replace this with explicit migrations.

Workers are included in `npm run start:dev`. If you want to run a worker-only process in a separate terminal, use:

```bash
cd backend
npm run start:worker
```

Do not run both `start:dev` and `start:worker` unless you intentionally want two worker processes consuming the same queues.

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the frontend at `http://localhost:5173`.

The Compose database maps container port `5432` to host port `5433` to avoid colliding with an existing local Postgres installation.

## API

### Register Partner

`POST /v1/partners/register`

```json
{
  "name": "Demo Partner",
  "callbackUrl": "https://partner.example/webhooks/gateway"
}
```

Returns the raw `apiKey` once. The backend stores only `apiKeyHash`.

### Current Partner

`GET /v1/partners/me`

Header:

```http
X-API-Key: pk_live_...
```

### Submit Job

`POST /v1/jobs`

Returns `202 Accepted` with `jobId` and `statusUrl`.

Headers:

```http
X-API-Key: pk_live_...
Idempotency-Key: partner-generated-key
Content-Type: multipart/form-data
```

Parts:

- `metadata`: JSON string with `externalId`, `type`, optional `callbackUrl`, optional `attributes`.
- `files`: one or more `application/pdf`, `image/png`, `image/jpeg`, or `image/webp` attachments.

Limits:

- 25 MB per file.
- 100 MB total attachments.

### Poll Job

`GET /v1/jobs/:id`

Statuses:

- `queued`
- `processing`
- `completed`
- `failed`

Webhook delivery status is tracked separately in `webhook_deliveries`.

### Report Token

`GET /v1/jobs/:id/report-token`

Returns a signed expiring download URL when a report exists.

### Download Report

`GET /v1/downloads/:token`

The token is HMAC-signed with `DOWNLOAD_TOKEN_SECRET` and expires after 15 minutes.

### Redeliver Webhook

`POST /v1/jobs/:id/redeliver-webhook`

Creates a new webhook delivery for a terminal job.

## PostgreSQL Tables and Indexes

### partners

```ts
{
  id: uuid,
  name: string,
  callbackUrl: string,
  apiKeyHash: string,
  webhookSecret: string,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

Indexes:

```ts
@Index('idx_partners_api_key_hash', ['apiKeyHash'], { unique: true })
```

### jobs

```ts
{
  id: uuid,
  partnerId: uuid,
  externalId: string,
  idempotencyKey: string,
  requestHash: string,
  metadata: jsonb,
  status: "queued" | "processing" | "completed" | "failed",
  failureReason?: string,
  reportPath?: string,
  createdAt: timestamp,
  updatedAt: timestamp,
  completedAt?: timestamp
}
```

Indexes:

```ts
@Index('idx_jobs_partner_idempotency', ['partnerId', 'idempotencyKey'], { unique: true })
@Index('idx_jobs_partner_external', ['partnerId', 'externalId'])
@Index('idx_jobs_status', ['status'])
@Index('idx_jobs_created_at', ['createdAt'])
```

### attachments

```ts
{
  id: uuid,
  jobId: uuid,
  partnerId: uuid,
  originalName: string,
  storedName: string,
  mimeType: string,
  size: number,
  path: string,
  createdAt: timestamp
}
```

Indexes:

```ts
@Index('idx_attachments_job', ['jobId'])
@Index('idx_attachments_partner', ['partnerId'])
```

### webhook_deliveries

```ts
{
  id: uuid,
  jobId: uuid,
  partnerId: uuid,
  url: string,
  status: "pending" | "delivered" | "failed",
  attemptCount: number,
  lastError?: string,
  nextAttemptAt?: timestamp,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

Indexes:

```ts
@Index('idx_webhook_deliveries_job', ['jobId'])
@Index('idx_webhook_deliveries_status', ['status'])
@Index('idx_webhook_deliveries_next_attempt', ['nextAttemptAt'])
```

### dead_letters

```ts
{
  id: uuid,
  jobId: uuid,
  partnerId: uuid,
  reason: string,
  payload: jsonb,
  createdAt: timestamp
}
```

Indexes:

```ts
@Index('idx_dead_letters_job', ['jobId'])
@Index('idx_dead_letters_created_at', ['createdAt'])
```

## Idempotency

`POST /v1/jobs` requires `Idempotency-Key`.

The backend scopes uniqueness by `partnerId + idempotencyKey` using a compound unique Postgres index:

```ts
@Index('idx_jobs_partner_idempotency', ['partnerId', 'idempotencyKey'], { unique: true })
```

The job stores a `requestHash` derived from normalized metadata and attachment hashes.

Behavior:

- Same partner, same key, same request hash: return the existing job.
- Same partner, same key, different payload: return `409 IDEMPOTENCY_CONFLICT`.
- Different partners may reuse the same idempotency key.

## Storage

Uploaded files are stored locally under `backend/storage/uploads`. Attachments are encrypted at rest with AES-256-GCM using `STORAGE_ENCRYPTION_SECRET`. Generated reports are stored under `backend/storage/reports`. Filenames are random internal names; original names are kept only in Postgres metadata.

Files are never served publicly. Reports can only be fetched through `GET /v1/downloads/:token` with a signed expiring token.

Production storage should use private S3/GCS/Azure Blob buckets with KMS encryption, object lifecycle policies, malware scanning, and tenant-aware access controls.

## Webhooks

When a job reaches a terminal processing state (`completed` or `failed`), the backend creates a `webhook_deliveries` row and queues delivery in BullMQ.

The webhook payload includes:

```json
{
  "id": "deliveryId",
  "event": "job.finished",
  "job": {
    "id": "jobId",
    "externalId": "partner-external-id",
    "status": "completed",
    "failureReason": null,
    "reportDownloadUrl": "http://localhost:3000/v1/downloads/token"
  },
  "deliveryAttempt": 1
}
```

Headers:

```http
X-Gateway-Timestamp: 1781800000
X-Gateway-Signature: v1=<hmac_sha256>
X-Gateway-Delivery-Id: deliveryId
```

Signature base string:

```text
<timestamp>.<raw JSON body>
```

Delivery is at least once. BullMQ retries failed deliveries with exponential backoff. After the configured attempts are exhausted, the webhook delivery becomes `failed` and a `dead_letters` record is written. The job status remains about processing only: `completed` or `failed`.

Partners should avoid double-processing by storing `X-Gateway-Delivery-Id` or by making updates idempotent on `(event, job.id)`.

## Structured Errors

Errors are returned in a branchable shape:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Metadata validation failed.",
    "details": []
  }
}
```

Important codes:

- `MISSING_API_KEY`
- `INVALID_API_KEY`
- `MISSING_IDEMPOTENCY_KEY`
- `METADATA_INVALID_JSON`
- `VALIDATION_FAILED`
- `IDEMPOTENCY_CONFLICT`
- `JOB_NOT_FOUND`
- `INVALID_DOWNLOAD_TOKEN`
- `DOWNLOAD_TOKEN_EXPIRED`
- `REPORT_NOT_FOUND`

## Tests

Run backend tests:

```bash
cd backend
npm test
```

Included tests cover stable idempotency hashing and webhook signing. For delivery/retry behavior, I would add integration tests around a fake webhook receiver that returns 500 for the first attempts and 200 later, then assert `webhook_deliveries.attemptCount`, `status`, and `dead_letters` rows.

## What I Would Do With More Time

- Replace `synchronize` with generated TypeORM migrations.
- Add integration tests with Testcontainers for Postgres and Redis.
- Add OpenAPI generation and published API examples.
- Add webhook receiver verification samples for Node, Python, and cURL.
- Add API key rotation, scoped keys, and audit logs.
- Add private cloud object storage with KMS, signed internal URLs, and antivirus scanning.
- Add more detailed delivery dashboards and worker metrics.
- Add attachment preview rendering in generated PDFs.
