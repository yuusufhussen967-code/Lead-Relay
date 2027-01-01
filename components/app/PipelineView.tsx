'use client';

import type { Lead, Stage } from '@/lib/app-types';
import { STAGES, money } from '@/lib/app-types';
import { Avatar } from './Avatar';
import { PriorityBadge } from './Badges';

export function PipelineView({
  leads,
  onNewLead,
  onSelectLead,
  onChangeStage,
}: {
  leads: Lead[];
  onNewLead: () => void;
  onSelectLead: (id: string) => void;
  onChangeStage: (lead: Lead, stage: Stage) => void;
}) {
  const active = leads.filter((l) => !l.archived);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pipeline</h1>
          <p className="text-sm text-ink-soft">Move leads through your stages. {active.length} active leads.</p>
        </div>
        <button onClick={onNewLead} className="btn-primary">+ New lead</button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-3 -mx-1 px-1">
        {STAGES.map((stage) => {
          const items = active
            .filter((l) => l.stage === stage)
            .sort((a, b) => {
              const p: Record<string, number> = { Urgent: 0, High: 1, Normal: 2, Low: 3 };
              return (p[a.priority] ?? 2) - (p[b.priority] ?? 2) || b.created_at.localeCompare(a.created_at);
            });
          const total = items.reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);
          const tone =
            stage === 'Won' ? 'bg-emerald-500' : stage === 'Lost' ? 'bg-red-400' : stage === 'New' ? 'bg-ink-mute/50' : 'bg-brand-500';
          return (
            <div key={stage} className="w-72 shrink-0 rounded-xl border border-line bg-wash p-3 flex flex-col">
              <div className="flex items-center justify-between gap-2 px-1 pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${tone}`} />
                  <p className="text-sm font-bold text-ink truncate">{stage}</p>
                  <span className="rounded-full bg-white border border-line px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                    {items.length}
                  </span>
                </div>
                {total > 0 && <p className="text-[11px] font-semibold text-ink-mute shrink-0">{money(total)}</p>}
              </div>

              <div className="space-y-2 min-h-[60px]">
                {items.length === 0 ? (
                  <p className="text-xs text-ink-mute text-center py-5 rounded-lg border border-dashed border-line bg-white/60">
                    No leads here.
                  </p>
                ) : (
                  items.map((lead) => (
                    <div key={lead.id} className="rounded-lg border border-line bg-white p-3 shadow-sm">
                      <button onClick={() => onSelectLead(lead.id)} className="w-full text-left">
                        <div className="flex items-start gap-2">
                          <Avatar name={lead.customer_name} small />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">{lead.customer_name}</p>
                            <p className="text-xs text-ink-mute truncate">
                              {lead.service || 'No service'}{lead.location ? ` · ${lead.location}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <PriorityBadge priority={lead.priority} />
                          {lead.estimated_value != null && (
                            <p className="text-xs font-semibold text-ink ml-auto">{money(lead.estimated_value, lead.currency_code)}</p>
                          )}
                        </div>
                      </button>
                      <div className="mt-2 pt-2 border-t border-line flex items-center gap-2">
                        <label className="text-[11px] font-semibold text-ink-mute" htmlFor={`stage-${lead.id}`}>Stage</label>
                        <select
                          id={`stage-${lead.id}`}
                          value={lead.stage}
                          onChange={(e) => onChangeStage(lead, e.target.value as Stage)}
                          className="flex-1 rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink focus:outline-none focus:border-brand-400"
                        >
                          {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
