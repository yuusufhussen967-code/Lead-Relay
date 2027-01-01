'use client';

import { useEffect, useState, FormEvent } from 'react';
import type { Lead, Stage, Priority, Member } from '@/lib/app-types';
import { SERVICES, SOURCES, addDays, today } from '@/lib/app-types';

type FormState = {
  customer_name: string;
  phone: string;
  email: string;
  company: string;
  service: string;
  source: string;
  location: string;
  estimated_value: string;
  stage: Stage;
  priority: Priority;
  notes: string;
  follow_date: string;
  follow_method: string;
  follow_note: string;
  assigned_to: string;
};

const empty: FormState = {
  customer_name: '', phone: '', email: '', company: '', service: '',
  source: 'Phone call', location: '', estimated_value: '', stage: 'New',
  priority: 'Normal', notes: '', follow_date: '', follow_method: 'Call', follow_note: '',
  assigned_to: '',
};

export default function LeadFormModal({
  open,
  mode,
  initial,
  busy,
  error,
  members = [],
  existingLeads = [],
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  initial?: Lead | null;
  busy: boolean;
  error: string;
  members?: Member[];
  existingLeads?: Lead[];
  onClose: () => void;
  onSubmit: (values: FormState) => void;
}) {
  const [form, setForm] = useState<FormState>(empty);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    if (!open) return;
    setShowDetails(false);
    if (mode === 'edit' && initial) {
      setForm({
        customer_name: initial.customer_name,
        phone: initial.phone,
        email: initial.email,
        company: initial.company,
        service: initial.service,
        source: initial.source || 'Phone call',
        location: initial.location,
        estimated_value: initial.estimated_value != null ? String(initial.estimated_value) : '',
        stage: initial.stage,
        priority: initial.priority,
        notes: initial.notes,
        follow_date: '',
        follow_method: 'Call',
        follow_note: '',
        assigned_to: initial.assigned_to || '',
      });
    } else {
      setForm(empty);
    }
  }, [open, mode, initial]);

  if (!open) return null;

  const isCreate = mode === 'create';
  const showAll = !isCreate || showDetails;
  const phoneDigits = form.phone.replace(/\D/g, '');
  const emailKey = form.email.trim().toLowerCase();
  const duplicates = isCreate
    ? existingLeads.filter((l) => {
        if (phoneDigits.length >= 6 && l.phone.replace(/\D/g, '') === phoneDigits) return true;
        if (emailKey.length >= 5 && l.email.trim().toLowerCase() === emailKey) return true;
        return false;
      })
    : [];

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.customer_name.trim()) return;
    onSubmit(form);
  }

  return (
    <div className="fixed inset-0 z-40 bg-[#121b38]/60 flex items-start justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="card w-full max-w-2xl p-5 sm:p-7 relative my-4 sm:my-8 max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 rounded-full p-2 text-ink-mute hover:text-ink hover:bg-wash"
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" />
          </svg>
        </button>
        <h2 className="text-lg font-bold tracking-tight pr-8">{isCreate ? 'New lead' : 'Edit lead'}</h2>
        <p className="mt-1 text-sm text-ink-soft">
          {isCreate ? 'Name and phone is enough. Add more if you need it.' : 'Update the details for this lead.'}
        </p>

        <form onSubmit={submit} className="mt-4 space-y-4">
          {/* Fast capture fields: always visible */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="field">
              <span>Customer name</span>
              <input
                required
                autoFocus
                autoComplete="off"
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                placeholder="Pat Morris"
              />
            </div>
            <div className="field">
              <span>Phone</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="01234 567890"
              />
            </div>
          </div>

          {isCreate && duplicates.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900" role="status">
              <p className="font-semibold">Possible duplicate. This phone or email is already on {duplicates.length === 1 ? 'a lead' : `${duplicates.length} leads`}:</p>
              <ul className="mt-1 space-y-0.5">
                {duplicates.slice(0, 3).map((d) => (
                  <li key={d.id}>{d.customer_name} · {d.stage}{d.archived ? ' · archived' : ''}</li>
                ))}
              </ul>
              <p className="mt-1">Check the old lead before you save.</p>
            </div>
          )}

          <div className="field">
            <span>Service</span>
            <div className="flex flex-wrap gap-2">
              {SERVICES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm({ ...form, service: form.service === s ? '' : s })}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    form.service === s ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {isCreate && (
            <div className="field">
              <span>Follow-up reminder</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Tomorrow', days: 1 },
                  { label: 'In 3 days', days: 3 },
                  { label: 'Next week', days: 7 },
                ].map((p) => {
                  const date = addDays(p.days);
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setForm({ ...form, follow_date: form.follow_date === date ? '' : date })}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                        form.follow_date === date ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setForm({ ...form, follow_date: '' })}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    !form.follow_date ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300'
                  }`}
                >
                  No reminder
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  min={today()}
                  value={form.follow_date}
                  onChange={(e) => setForm({ ...form, follow_date: e.target.value })}
                  className="w-full sm:w-auto"
                  aria-label="Follow-up date"
                />
                <span className="text-xs text-ink-mute">
                  {form.follow_date
                    ? `Reminder: ${new Date(`${form.follow_date}T09:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at 9:00`
                    : 'Tap a shortcut or pick a date.'}
                </span>
              </div>
            </div>
          )}

          {isCreate && (
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="text-sm font-semibold text-brand-700 hover:text-brand-800 flex items-center gap-1"
              aria-expanded={showDetails}
            >
              {showDetails ? 'Hide extra details' : 'More details (optional)'}
              <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          {showAll && (
            <div className="space-y-4 border-t border-line pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field">
                  <span>Email</span>
                  <input type="email" inputMode="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="pat@morris.co.uk" />
                </div>
                <div className="field">
                  <span>Company</span>
                  <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Morris Plumbing" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field">
                  <span>Source</span>
                  <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                    {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="field">
                  <span>Location</span>
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Leeds" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field">
                  <span>Estimated value (USD)</span>
                  <input type="number" inputMode="decimal" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} placeholder="1200" />
                </div>
                <div className="field">
                  <span>Stage</span>
                  <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as Stage })}>
                    {['New', 'Contacted', 'Qualified', 'Quote sent', 'Negotiation', 'Won', 'Lost'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field">
                  <span>Priority</span>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                    {['Low', 'Normal', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="field">
                  <span>Owner</span>
                  <select value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
                    <option value="">Unassigned</option>
                    {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}
                  </select>
                </div>
              </div>

              <div className="field">
                <span>Notes</span>
                <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any details from the enquiry." />
              </div>

            </div>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2 sticky bottom-0 bg-white">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button
              type="submit"
              disabled={busy || !form.customer_name.trim()}
              className={`btn ${busy || !form.customer_name.trim() ? 'btn-disabled' : 'btn-primary'} min-w-[110px]`}
            >
              {busy ? 'Saving…' : isCreate ? 'Save lead' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
