import { FormEvent, useState } from 'react';
import { api, Partner } from '../api/client';

export function RegisterPartner() {
  const [name, setName] = useState('Demo Partner');
  const [callbackUrl, setCallbackUrl] = useState('https://partner.example/webhooks/gateway');
  const [result, setResult] = useState<{ partner: Partner; apiKey: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const response = await api.post('/v1/partners/register', { name, callbackUrl });
    setResult(response.data);
    localStorage.setItem('gateway_api_key', response.data.apiKey);
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[420px_1fr]">
      <form className="panel grid gap-4" onSubmit={submit}>
        <h1 className="text-xl font-bold">Register Partner</h1>
        <label>Name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Callback URL<input value={callbackUrl} onChange={(event) => setCallbackUrl(event.target.value)} /></label>
        <button className="button" type="submit">Create API key</button>
      </form>
      <div className="panel">
        <h2 className="mb-3 font-bold">Credentials</h2>
        {result ? (
          <div className="grid gap-3">
            <label>Partner ID<input readOnly value={result.partner.id} /></label>
            <label>API key<input readOnly value={result.apiKey} /></label>
            <label>Webhook secret<input readOnly value={result.partner.webhookSecret} /></label>
          </div>
        ) : (
          <p className="text-sm text-muted">Register to receive an API key. The raw key is only shown once.</p>
        )}
      </div>
    </section>
  );
}
