import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import { Activity, FileText, KeyRound, Play, Rows3, ScrollText } from 'lucide-react';
import './styles/index.css';
import { ApiDocs } from './pages/ApiDocs';
import { JobDetail } from './pages/JobDetail';
import { Jobs } from './pages/Jobs';
import { Overview } from './pages/Overview';
import { RegisterPartner } from './pages/RegisterPartner';
import { SubmitJob } from './pages/SubmitJob';

const nav = [
  { to: '/', label: 'Overview', icon: Activity },
  { to: '/register', label: 'Register Partner', icon: KeyRound },
  { to: '/jobs', label: 'Jobs', icon: Rows3 },
  { to: '/submit', label: 'Submit Test Job', icon: Play },
  { to: '/docs', label: 'API Docs', icon: ScrollText },
];

function Shell() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-3 font-bold">
            <FileText className="h-6 w-6 text-brand" />
            Integration Gateway
          </Link>
          <nav className="flex flex-wrap gap-1">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-semibold ${
                    isActive ? 'bg-brand text-white' : 'text-muted hover:bg-slate-100'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-5">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/register" element={<RegisterPartner />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/submit" element={<SubmitJob />} />
          <Route path="/docs" element={<ApiDocs />} />
        </Routes>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  </React.StrictMode>,
);
