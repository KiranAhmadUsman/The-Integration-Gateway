export function ApiDocs() {
  return (
    <section className="panel grid max-w-4xl gap-4">
      <h1 className="text-xl font-bold">API Docs</h1>
      <pre className="overflow-auto rounded-md bg-slate-950 p-4 text-sm text-slate-100">{`POST /v1/partners/register
GET  /v1/partners/me
POST /v1/jobs
GET  /v1/jobs/:id
GET  /v1/jobs/:id/report-token
GET  /v1/downloads/:token
POST /v1/jobs/:id/redeliver-webhook`}</pre>
      <h2 className="font-bold">Authentication</h2>
      <p className="text-sm text-muted">Send <code>X-API-Key</code> with every partner API request after registration.</p>
      <h2 className="font-bold">Idempotency</h2>
      <p className="text-sm text-muted"><code>POST /v1/jobs</code> requires <code>Idempotency-Key</code>. A retry with the same request hash returns the existing job; a different payload returns <code>IDEMPOTENCY_CONFLICT</code>.</p>
      <h2 className="font-bold">Webhook Verification</h2>
      <p className="text-sm text-muted">Verify <code>X-Gateway-Signature</code> against <code>{'timestamp.rawBody'}</code> using HMAC SHA-256 and reject stale timestamps.</p>
    </section>
  );
}
