export function StatusBadge({ status }: { status: string }) {
  const tone = status.includes('failed')
    ? 'bg-red-50 text-red-700'
    : status.includes('delivered') || status === 'completed'
      ? 'bg-emerald-50 text-emerald-700'
      : status === 'processing'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-slate-100 text-slate-700';
  return <span className={`inline-flex h-6 items-center rounded-full px-2 text-xs font-bold ${tone}`}>{status}</span>;
}
