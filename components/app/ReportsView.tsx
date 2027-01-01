'use client';

import { useState } from 'react';
import type { Lead, FollowUp, Activity, Member } from '@/lib/app-types';
import { STAGES, today, dateKey, addDays, money } from '@/lib/app-types';

function pct(part: number, total: number) {
  if (!total) return '0%';
  return `${Math.round((part / total) * 100)}%`;
}

export function ReportsView({
  leads,
  followUps,
  activities,
  members,
  onGoLeads,
}: {
  leads: Lead[];
  followUps: FollowUp[];
  activities: Activity[];
  members: Member[];
  onGoLeads: () => void;
}) {
  const [range, setRange] = useState<'30' | '90' | '365' | 'all'>('all');
  const allActive = leads.filter((l) => !l.archived);
  const cutoff = range === 'all' ? '' : addDays(-Number(range));
  const active = cutoff ? allActive.filter((l) => dateKey(l.created_at) >= cutoff) : allActive;
  const won = active.filter((l) => l.stage === 'Won');
  const lost = active.filter((l) => l.stage === 'Lost');
  const open = active.filter((l) => !['Won', 'Lost'].includes(l.stage));
  const closed = won.length + lost.length;
  const winRate = closed ? Math.round((won.length / closed) * 100) : 0;
  const pipelineValue = open.reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);
  const wonValue = won.reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);
  const avgWon = won.length ? wonValue / won.length : 0;

  const monthKey = today().slice(0, 7);
  const thisMonth = active.filter((l) => dateKey(l.created_at).slice(0, 7) === monthKey).length;

  const stageCounts = STAGES.map((s) => ({ stage: s, count: active.filter((l) => l.stage === s).length }));
  const maxStage = Math.max(1, ...stageCounts.map((s) => s.count));

  const sourceNames = Array.from(new Set(active.map((l) => (l.source || 'Unknown').trim() || 'Unknown')));
  const sources = sourceNames
    .map((name) => {
      const items = active.filter((l) => ((l.source || 'Unknown').trim() || 'Unknown') === name);
      const sWon = items.filter((l) => l.stage === 'Won');
      const sClosed = items.filter((l) => ['Won', 'Lost'].includes(l.stage)).length;
      return {
        name,
        count: items.length,
        won: sWon.length,
        winRate: sClosed ? Math.round((sWon.length / sClosed) * 100) : 0,
        value: sWon.reduce((s, l) => s + (Number(l.estimated_value) || 0), 0),
      };
    })
    .sort((a, b) => b.count - a.count);

  const serviceNames = Array.from(new Set(active.map((l) => l.service).filter(Boolean)));
  const services = serviceNames
    .map((name) => ({ name, count: active.filter((l) => l.service === name).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const maxService = Math.max(1, ...services.map((s) => s.count));

  // Last 6 months of new leads.
  const months: { key: string; label: string; count: number }[] = [];
  const cursor = new Date();
  cursor.setDate(1);
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: d.toLocaleDateString(undefined, { month: 'short' }),
      count: active.filter((l) => dateKey(l.created_at).slice(0, 7) === key).length,
    });
  }
  const maxMonth = Math.max(1, ...months.map((m) => m.count));

  const todayKey = today();
  const openFollow = followUps.filter((f) => !f.completed_at);
  const doneFollow = followUps.filter((f) => f.completed_at);
  const overdue = openFollow.filter((f) => dateKey(f.due_at) < todayKey).length;
  const notes = activities.filter((a) => a.kind === 'note').length;

  // Average days from lead creation to the last update on won leads.
  const avgDaysToWin = won.length
    ? Math.round(
        won.reduce(
          (s, l) =>
            s + Math.max(0, (new Date(l.updated_at).getTime() - new Date(l.created_at).getTime()) / 86400000),
          0
        ) / won.length
      )
    : null;

  // Owner performance for leads in the chosen range.
  const ownerRows = ([null, ...members.map((m) => m.user_id)] as (string | null)[])
    .map((id) => {
      const name = id
        ? members.find((m) => m.user_id === id)?.display_name || 'Member'
        : 'Unassigned';
      const items = active.filter((l) => (l.assigned_to || null) === id);
      const oWon = items.filter((l) => l.stage === 'Won');
      const oClosed = items.filter((l) => ['Won', 'Lost'].includes(l.stage)).length;
      return {
        id: id || 'none',
        name,
        count: items.length,
        won: oWon.length,
        winRate: oClosed ? Math.round((oWon.length / oClosed) * 100) : 0,
        value: oWon.reduce((s, l) => s + (Number(l.estimated_value) || 44), 0),
      };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.won - a.won || b.count - a.count);

  // Aging of all open leads, not only the chosen range.
  const nowTs = Date.now();
  const openAll = allActive.filter((l) => !['Won', 'Lost'].includes(l.stage));
  const ageBuckets = [
    { label: '0–7 days', min: 0, max: 7 },
    { label: '8–14 days', min: 8, max: 14 },
    { label: '15–30 days', min: 15, max: 30 },
    { label: '31+ days', min: 31, max: Number.POSITIVE_INFINITY },
  ].map((b) => ({
    ...b,
    count: openAll.filter((l) => {
      const days = Math.floor((nowTs - new Date(l.created_at).getTime()) / 86400000);
      return days >= b.min && days <= b.max;
    }).length,
  }));
  const maxAge = Math.max(1, ...ageBuckets.map((b) => b.count));
  const staleCount = ageBuckets[2].count + ageBuckets[3].count;

  const kpis = [
    { label: 'Total leads', value: String(active.length) },
    { label: 'Win rate', value: closed ? `${winRate}%` : '—' },
    { label: 'Open pipeline', value: money(pipelineValue), accent: 'text-brand-700' },
    { label: 'Won value', value: money(wonValue), accent: 'text-emerald-700' },
    { label: 'Avg won job', value: won.length ? money(avgWon) : '—' },
    { label: 'Avg days to win', value: avgDaysToWin == null ? '—' : `${avgDaysToWin} days` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-ink-soft">How your leads move from first call to paid job.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="filters" role="group" aria-label="Date range">
            {([['30', '30 days'], ['90', '90 days'], ['365', '12 months'], ['all', 'All time']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setRange(key)}
                className={range === key ? 'bg-brand-600 text-white' : 'border border-line'}
              >
                {label}
              </button>
            ))}
          </div>
          <button onClick={onGoLeads} className="btn-secondary">Go to leads</button>
        </div>
      </div>

      <p className="text-xs text-ink-mute -mt-2">
        Showing leads created in this range. Lead aging shows all open leads. New this month: {thisMonth}.
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="card p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-mute">{k.label}</p>
            <p className={`mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight ${k.accent || 'text-ink'}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Funnel */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight">Pipeline funnel</h2>
          <p className="text-xs text-ink-mute mt-0.5">Lead count in each stage.</p>
          <div className="mt-4 space-y-3">
            {stageCounts.map((s) => (
              <div key={s.stage}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-semibold text-ink">{s.stage}</span>
                  <span className="text-ink-soft tabular-nums">{s.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-wash overflow-hidden">
                  <div
                    className={`h-full rounded-full ${s.stage === 'Won' ? 'bg-emerald-500' : s.stage === 'Lost' ? 'bg-red-400' : 'bg-brand-500'}`}
                    style={{ width: `${(s.count / maxStage) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6 month trend */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight">New leads, last 6 months</h2>
          <p className="text-xs text-ink-mute mt-0.5">Are you getting more enquiries over time?</p>
          <div className="mt-6 h-44 flex items-end gap-3">
            {months.map((m) => (
              <div key={m.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-semibold text-ink">{m.count}</span>
                <div
                  className="w-full max-w-[42px] rounded-t-lg bg-brand-500/85"
                  style={{ height: `${Math.max(4, (m.count / maxMonth) * 100)}%` }}
                  title={`${m.count} leads`}
                />
                <span className="text-[11px] font-medium text-ink-mute">{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sources */}
        <div className="card p-5 sm:p-6 lg:col-span-2">
          <h2 className="text-base font-bold tracking-tight">Where leads come from</h2>
          <p className="text-xs text-ink-mute mt-0.5">Find the sources that bring real jobs, not just names.</p>
          {sources.length === 0 ? (
            <p className="text-sm text-ink-mute py-6 text-center">No leads yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm min-w-[520px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-ink-mute border-b border-line">
                    <th className="py-2 font-semibold">Source</th>
                    <th className="py-2 font-semibold text-right">Leads</th>
                    <th className="py-2 font-semibold text-right">Won</th>
                    <th className="py-2 font-semibold text-right">Win rate</th>
                    <th className="py-2 font-semibold text-right">Won value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {sources.map((s) => (
                    <tr key={s.name}>
                      <td className="py-3 font-semibold text-ink">{s.name}</td>
                      <td className="py-3 text-right tabular-nums text-ink-soft">{s.count}</td>
                      <td className="py-3 text-right tabular-nums text-ink-soft">{s.won}</td>
                      <td className="py-3 text-right tabular-nums text-ink-soft">{s.winRate}%</td>
                      <td className="py-3 text-right tabular-nums font-semibold text-emerald-700">{money(s.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Services */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight">Top services</h2>
          <p className="text-xs text-ink-mute mt-0.5">What customers ask for most.</p>
          {services.length === 0 ? (
            <p className="text-sm text-ink-mute py-6 text-center">No services on your leads yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {services.map((s) => (
                <div key={s.name}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-semibold text-ink">{s.name}</span>
                    <span className="text-ink-soft tabular-nums">{s.count}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-wash overflow-hidden">
                    <div className="h-full rounded-full bg-violet-500" style={{ width: `${(s.count / maxService) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Follow-up health */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight">Follow-up health</h2>
          <p className="text-xs text-ink-mute mt-0.5">Reminders are the heart of LeadRelay.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { label: 'Open', value: openFollow.length },
              { label: 'Overdue', value: overdue, warn: overdue > 0 },
              { label: 'Completed', value: doneFollow.length, good: true },
              { label: 'Notes added', value: notes },
            ].map((f) => (
              <div key={f.label} className="rounded-lg border border-line bg-wash p-3">
                <p className={`text-xl font-extrabold tracking-tight ${f.warn ? 'text-red-600' : f.good ? 'text-emerald-700' : 'text-ink'}`}>{f.value}</p>
                <p className="text-xs font-medium text-ink-mute mt-0.5">{f.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-soft mb-1">
              <span>Completion rate</span>
              <span>{pct(doneFollow.length, doneFollow.length + openFollow.length)}</span>
            </div>
            <div className="h-2.5 rounded-full bg-wash overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: pct(doneFollow.length, doneFollow.length + openFollow.length) }} />
            </div>
          </div>
        </div>

        {/* Lead aging */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight">Lead aging</h2>
          <p className="text-xs text-ink-mute mt-0.5">
            Days since each open lead was added. {staleCount > 0 ? `${staleCount} open lead${staleCount === 1 ? '' : 's'} older than 14 days.` : 'No open lead is older than 14 days.'}
          </p>
          {openAll.length === 0 ? (
            <p className="text-sm text-ink-mute py-6 text-center">No open leads.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {ageBuckets.map((b) => (
                <div key={b.label}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-semibold text-ink">{b.label}</span>
                    <span className="text-ink-soft tabular-nums">{b.count}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-wash overflow-hidden">
                    <div
                      className={`h-full rounded-full ${b.min >= 15 ? 'bg-amber-500' : 'bg-brand-500'}`}
                      style={{ width: `${(b.count / maxAge) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Owner performance */}
        <div className="card p-5 sm:p-6 lg:col-span-2">
          <h2 className="text-base font-bold tracking-tight">Owner performance</h2>
          <p className="text-xs text-ink-mute mt-0.5">Who closes the most leads in this range.</p>
          {ownerRows.length === 0 ? (
            <p className="text-sm text-ink-mute py-6 text-center">No leads in this range.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm min-w-[520px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-ink-mute border-b border-line">
                    <th className="py-2 font-semibold">Owner</th>
                    <th className="py-2 font-semibold text-right">Leads</th>
                    <th className="py-2 font-semibold text-right">Won</th>
                    <th className="py-2 font-semibold text-right">Win rate</th>
                    <th className="py-2 font-semibold text-right">Won value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {ownerRows.map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 font-semibold text-ink">{o.name}</td>
                      <td className="py-3 text-right tabular-nums text-ink-soft">{o.count}</td>
                      <td className="py-3 text-right tabular-nums text-ink-soft">{o.won}</td>
                      <td className="py-3 text-right tabular-nums text-ink-soft">{o.winRate}%</td>
                      <td className="py-3 text-right tabular-nums font-semibold text-emerald-700">{money(o.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
