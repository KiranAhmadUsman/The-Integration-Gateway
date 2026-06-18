import { useEffect, useState } from 'react';
import { api, GatewayJob, Partner } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

export function Overview() {
  const [partner, setPartner] = useState<Partner | null>(null);
  const [jobs, setJobs] = useState<GatewayJob[]>([]);
  const apiKey = localStorage.getItem('gateway_api_key');

  useEffect(() => {
    if (!apiKey) return;
    api.get('/v1/partners/me').then((response) => setPartner(response.data)).catch(() => setPartner(null));
    api.get('/v1/jobs').then((response) => setJobs(response.data.jobs)).catch(() => setJobs([]));
  }, [apiKey]);

  return (
    <div className="grid gap-5">
      <section className="panel flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Overview</h1>
          <p className="text-sm text-muted">{partner ? partner.name : 'Register or add an API key to begin.'}</p>
        </div>
        <div className="text-right text-sm text-muted">{jobs.length} jobs</div>
      </section>
      <section className="grid gap-4 md:grid-cols-4">
        {['queued', 'processing', 'completed', 'failed'].map((status) => (
          <div className="panel" key={status}>
            <div className="text-2xl font-bold">{jobs.filter((job) => job.status === status).length}</div>
            <StatusBadge status={status} />
          </div>
        ))}
      </section>
    </div>
  );
}
