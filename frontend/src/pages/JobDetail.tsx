import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, GatewayJob } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

export function JobDetail() {
  const { id } = useParams();
  const [job, setJob] = useState<GatewayJob | null>(null);

  async function load() {
    if (!id) return;
    const response = await api.get(`/v1/jobs/${id}`);
    setJob(response.data);
  }

  useEffect(() => {
    load();
  }, [id]);

  async function redeliver() {
    await api.post(`/v1/jobs/${id}/redeliver-webhook`);
    await load();
  }

  if (!job) return <div className="panel text-sm text-muted">Loading job...</div>;

  return (
    <section className="grid gap-5 lg:grid-cols-[1fr_420px]">
      <div className="panel">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold">{job.id}</h1>
          <StatusBadge status={job.status} />
        </div>
        <pre className="max-h-[520px] overflow-auto rounded-md bg-slate-950 p-4 text-xs text-slate-100">{JSON.stringify(job.metadata, null, 2)}</pre>
      </div>
      <aside className="panel grid content-start gap-3">
        <label>External ID<input readOnly value={job.externalId} /></label>
        <label>Updated<input readOnly value={new Date(job.updatedAt).toLocaleString()} /></label>
        <button className="button-secondary" disabled={!job.reportDownloadUrl} onClick={() => job.reportDownloadUrl && window.open(job.reportDownloadUrl)}>
          Download report
        </button>
        <button className="button-secondary" onClick={redeliver}>Redeliver webhook</button>
      </aside>
    </section>
  );
}
