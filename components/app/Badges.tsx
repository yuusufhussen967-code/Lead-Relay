import type { Stage, Priority } from '@/lib/app-types';

const stageTones: Record<Stage, string> = {
  New: 'border-line bg-wash text-ink',
  Contacted: 'border-blue-200 bg-blue-50 text-blue-700',
  Qualified: 'border-violet-200 bg-violet-50 text-violet-700',
  'Quote sent': 'border-amber-200 bg-amber-50 text-amber-700',
  Negotiation: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  Won: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Lost: 'border-red-200 bg-red-50 text-red-700',
};

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${stageTones[stage]}`}>
      {stage}
    </span>
  );
}

const priorityTones: Record<Priority, string> = {
  Low: 'text-ink-mute',
  Normal: 'text-ink-soft',
  High: 'text-amber-700',
  Urgent: 'text-red-600',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === 'Normal' || priority === 'Low') return null;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide ${priorityTones[priority]}`}>
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="M12 3 2 20h20L12 3Z" strokeLinejoin="round" />
        <path d="M12 10v4M12 17v.5" strokeLinecap="round" />
      </svg>
      {priority}
    </span>
  );
}