import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, GatewayJob } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

export function Jobs() {
  const [jobs, setJobs] = useState<GatewayJob[]>([]);
  useEffect(() => {
    const load = () => api.get('/v1/jobs').then((response) => setJobs(response.data.jobs));
    load();
    const timer = window.setInterval(load, 2500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="panel">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Jobs</h1>
        <Link className="button" to="/submit">Submit test job</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-muted">
            <tr><th className="py-2">Job</th><th>External ID</th><th>Status</th><th>Updated</th></tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id} className="border-b border-line">
                <td className="py-3 font-mono text-xs"><Link className="text-brand" to={`/jobs/${job.id}`}>{job.id}</Link></td>
                <td>{job.externalId}</td>
                <td><StatusBadge status={job.status} /></td>
                <td>{new Date(job.updatedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
