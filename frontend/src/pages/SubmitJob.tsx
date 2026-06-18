import { FormEvent, useState } from 'react';
import { api } from '../api/client';

export function SubmitJob() {
  const [externalId, setExternalId] = useState(`ext-${Date.now()}`);
  const [type, setType] = useState('claim.review');
  const [callbackUrl, setCallbackUrl] = useState('https://partner.example/webhooks/gateway');
  const [attributes, setAttributes] = useState('{\n  "priority": "standard"\n}');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const files = (formElement.elements.namedItem('files') as HTMLInputElement).files;
    const form = new FormData();
    form.append('metadata', JSON.stringify({ externalId, type, callbackUrl, attributes: JSON.parse(attributes) }));
    Array.from(files ?? []).forEach((file) => form.append('files', file));
    const response = await api.post('/v1/jobs', form, {
      headers: { 'Idempotency-Key': `console-${crypto.randomUUID()}` },
    });
    setMessage(`Accepted ${response.data.id}`);
  }

  return (
    <form className="panel grid max-w-3xl gap-4" onSubmit={submit}>
      <h1 className="text-xl font-bold">Submit Test Job</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <label>External ID<input value={externalId} onChange={(event) => setExternalId(event.target.value)} /></label>
        <label>Type<input value={type} onChange={(event) => setType(event.target.value)} /></label>
      </div>
      <label>Callback URL<input value={callbackUrl} onChange={(event) => setCallbackUrl(event.target.value)} /></label>
      <label>Attributes JSON<textarea rows={7} value={attributes} onChange={(event) => setAttributes(event.target.value)} /></label>
      <label>Attachments<input name="files" type="file" multiple accept="application/pdf,image/png,image/jpeg,image/webp" /></label>
      <div className="flex items-center gap-3">
        <button className="button" type="submit">Submit</button>
        <span className="text-sm text-muted">{message}</span>
      </div>
    </form>
  );
}
