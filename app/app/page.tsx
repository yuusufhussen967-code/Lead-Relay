'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Session } from '@supabase/supabase-js';

type LeadRow = {
  id: string;
  workspace_id: string;
  customer_name: string;
  phone: string;
  email: string;
  company: string;
  service: string;
  source: string;
  location: string;
  estimated_value: number | null;
  currency_code: string;
  notes: string;
  stage: string;
  priority: string;
  archived: boolean;
  created_at: string;
  history: Array<{ when?: string; text?: string }> | null;
};

type FollowUpRow = {
  id: string;
  lead_id: string;
  workspace_id: string;
  due_at: string;
  method: string;
  note: string;
  completed_at: string | null;
};

type WorkspaceRow = { workspace_id: string; workspaces: { name: string } | null };

const serviceOptions = [
  { name: 'Roofing', hint: 'Repairs & installs' },
  { name: 'Plumbing', hint: 'Pipes & fixtures' },
  { name: 'Electrical', hint: 'Wiring & repairs' },
  { name: 'HVAC', hint: 'Heating & cooling' },
  { name: 'Cleaning', hint: 'Home & commercial' },
  { name: 'Landscaping', hint: 'Outdoor projects' },
  { name: 'Construction', hint: 'Build & renovate' },
  { name: 'Other', hint: 'Another service' },
];

const sourceOptions = [
  'Phone call',
  'Website form',
  'Walk-in',
  'Referral',
  'Social media',
  'Other',
];

const stageOptions = ['New', 'Contacted', 'Qualified', 'Quote sent', 'Negotiation', 'Won', 'Lost'];
const priorityOptions = ['Low', 'Normal', 'High', 'Urgent'];
const followMethodOptions = ['Call', 'Message', 'Email', 'Site visit', 'Other'];

const today = () => new Date().toISOString().slice(0, 10);
const initialsOf = (value: string) =>
  value.trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || '?';

const colors = ['#356BFF', '#7750F8', '#11A5B5', '#13A574', '#E8A008'];

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const color = colors[(name.charCodeAt(0) || 0) % colors.length];
  return (
    <span
      className={`rounded-full flex items-center justify-center font-semibold text-white ${small ? 'w-9 h-9 text-[12px]' : 'w-11 h-11 text-[14px]'}`}
      style={{ background: color }}
    >
      {initialsOf(name)}
    </span>
  );
}

function ErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export default function WebAppPage() {
  const router = useRouter();
  const { session, loading: authLoading, signOut } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState('My workspace');
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([]);
  const [filter, setFilter] = useState('All');
  const [followFilter, setFollowFilter] = useState<'All' | 'Today' | 'Overdue'>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    email: '',
    company: '',
    service: '',
    source: 'Phone call',
    location: '',
    estimated_value: '',
    stage: 'New',
    priority: 'Normal',
    follow_date: '',
    follow_method: 'Call',
    follow_note: '',
    notes: '',
  });

  const user = session?.user;
  const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Your account';

  useEffect(() => {
    if (!supabase) {
      setError('The LeadRelay backend is not configured. Add your Supabase URL and anon key to the environment.');
      return;
    }
  }, []);

  useEffect(() => {
    if (!session) {
      if (!authLoading) router.push('/sign-in');
      return;
    }
    let active = true;
    const load = async () => {
      if (!supabase || !session || !active) return;
      setBusy(true);
      setError('');
      try {
        const { data: membership, error: memberError } = await supabase
          .from('workspace_members')
          .select('workspace_id, workspaces(name)')
          .eq('user_id', session.user.id)
          .limit(1);
        if (memberError) throw memberError;
        const row = (membership as unknown as WorkspaceRow[])[0];
        let id = row?.workspace_id;
        let name = row?.workspaces?.name || 'My workspace';
        if (!id) {
          const proposed = `${displayName}'s workspace`.slice(0, 120);
          const { data, error: createError } = await supabase.rpc('create_workspace', { workspace_name: proposed });
          if (createError) throw createError;
          id = data as string;
          name = proposed;
        }
        const [leadRes, followRes] = await Promise.all([
          supabase
            .from('leads')
            .select('id,workspace_id,customer_name,phone,email,company,service,source,location,estimated_value,currency_code,notes,stage,priority,archived,created_at,history')
            .eq('workspace_id', id)
            .order('created_at', { ascending: false }),
          supabase
            .from('follow_ups')
            .select('id,lead_id,workspace_id,due_at,method,note,completed_at')
            .eq('workspace_id', id)
            .order('due_at', { ascending: true }),
        ]);
        if (leadRes.error) throw leadRes.error;
        if (followRes.error) throw followRes.error;
        setWorkspaceId(id);
        setWorkspaceName(name);
        setLeads((leadRes.data || []) as LeadRow[]);
        setFollowUps((followRes.data || []) as FollowUpRow[]);
      } catch (caught) {
        setError(ErrorMessage(caught));
      } finally {
        if (active) setBusy(false);
      }
    };
    load();
    return () => { active = false; };
  }, [session, authLoading, displayName, router]);

  const shown = useMemo(
    () =>
      leads.filter(
        (lead) =>
          (filter === 'All' || lead.stage === filter) &&
          !lead.archived &&
          `${lead.customer_name} ${lead.phone} ${lead.email} ${lead.service} ${lead.source} ${lead.company}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [leads, filter, query],
  );

  const selected = selectedId ? leads.find((l) => l.id === selectedId) : null;

  const activeCount = leads.filter((l) => !['Won', 'Lost'].includes(l.stage) && !l.archived).length;
  const dueToday = followUps.filter((f) => !f.completed_at && f.due_at.slice(0, 10) === today()).length;
  const overdue = followUps.filter((f) => !f.completed_at && f.due_at.slice(0, 10) < today()).length;
  const pipelineValue = leads
    .filter((l) => !['Won', 'Lost'].includes(l.stage) && !l.archived)
    .reduce((sum, l) => sum + (Number(l.estimated_value) || 0), 0);
  const wonValue = leads.filter((l) => l.stage === 'Won').reduce((sum, l) => sum + (Number(l.estimated_value) || 0), 0);

  const leadFor = (id: string) => leads.find((l) => l.id === id);
  const openFollowUps = followUps
    .filter((f) => !f.completed_at)
    .filter((f) =>
      followFilter === 'All'
        ? true
        : followFilter === 'Today'
          ? f.due_at.slice(0, 10) === today()
          : f.due_at.slice(0, 10) < today(),
    )
    .sort((a, b) => a.due_at.localeCompare(b.due_at))
    .slice(0, 8);

  async function createLead(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !user || !workspaceId) return;
    setBusy(true);
    setError('');
    try {
      const payload = {
        workspace_id: workspaceId,
        created_by: user.id,
        customer_name: form.customer_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        company: form.company.trim(),
        service: form.service.trim(),
        source: form.source,
        location: form.location.trim(),
        estimated_value: form.estimated_value ? Number(form.estimated_value) : null,
        currency_code: 'USD',
        notes: form.notes.trim(),
        stage: form.stage,
        priority: form.priority,
      };
      const { data, error: insertError } = await supabase.from('leads').insert(payload).select('*').single();
      if (insertError) throw insertError;
      const lead = data as LeadRow;
      setLeads((items) => [lead, ...items]);
      if (form.follow_date) {
        const { data: followData, error: followError } = await supabase.from('follow_ups').insert({
          workspace_id: workspaceId,
          lead_id: lead.id,
          created_by: user.id,
          due_at: new Date(`${form.follow_date}T09:00:00`).toISOString(),
          method: form.follow_method,
          note: form.follow_note,
        }).select('*').single();
        if (followError) setError(`Lead saved, but its follow-up could not be saved: ${followError.message}`);
        else setFollowUps((items) => [...items, followData as FollowUpRow]);
      }
      setForm({
        customer_name: '', phone: '', email: '', company: '', service: '', source: 'Phone call',
        location: '', estimated_value: '', stage: 'New', priority: 'Normal',
        follow_date: '', follow_method: 'Call', follow_note: '', notes: '',
      });
      setCreateOpen(false);
    } catch (caught) {
      setError(ErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function completeFollowUp(item: FollowUpRow) {
    if (!supabase || !workspaceId) return;
    setError('');
    const stamp = new Date().toISOString();
    const { error: updateError } = await supabase.from('follow_ups').update({ completed_at: stamp }).eq('id', item.id).eq('workspace_id', workspaceId);
    if (updateError) setError(updateError.message);
    else setFollowUps((items) => items.map((r) => (r.id === item.id ? { ...r, completed_at: stamp } : r)));
  }

  async function deleteLead() {
    if (!supabase || !workspaceId || !selectedId) return;
    setBusy(true);
    setError('');
    try {
      const { error } = await supabase.from('leads').delete().eq('id', selectedId).eq('workspace_id', workspaceId);
      if (error) throw error;
      setLeads((items) => items.filter((l) => l.id !== selectedId));
      setSelectedId(null);
    } catch (caught) {
      setError(ErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.push('/');
  }

  if (!supabaseConfigured) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <div className="flex-1 container-page flex justify-center py-14 sm:py-20">
          <div className="w-full max-w-md">
            <div className="card p-6 sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight">Web app</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                The LeadRelay backend is not configured yet. Add{' '}
                <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to the environment.
              </p>
              <div className="mt-6 border-t border-line pt-5 text-sm text-ink-soft">
                <a href="/" className="font-semibold text-brand-700 hover:text-brand-800">← Back to the site</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (authLoading || !session) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <div className="flex-1 container-page flex justify-center py-14 sm:py-20">
          <div className="w-full max-w-md">
            <div className="card p-6 sm:p-8">
              <div className="brandmark inline-flex">L</div>
              <h1 className="mt-4 text-2xl font-bold tracking-tight">LeadRelay</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {busy ? 'Loading your workspace…' : 'Checking your session…'}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !busy) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <div className="flex-1 container-page flex justify-center py-14 sm:py-20">
          <div className="w-full max-w-md">
            <div className="card p-6 sm:p-8">
              <div className="brandmark inline-flex">L</div>
              <h1 className="mt-4 text-2xl font-bold tracking-tight">Something went wrong</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{error}</p>
              <div className="mt-6 flex gap-3">
                <button onClick={() => { setError(''); router.push('/sign-in'); }} className="btn-primary">Sign in again</button>
                <button onClick={() => router.push('/')} className="btn-secondary">Back to the site</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-wash">
      {/* Topbar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line/70 bg-white/90 backdrop-blur px-4 sm:px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="brandmark inline-flex">L</span>
          <div className="hidden sm:block">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-mute">Workspace</p>
            <p className="text-sm font-semibold text-ink max-w-[180px] truncate">{workspaceName}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2">
            <Avatar name={displayName} />
            <span className="text-sm font-medium text-ink max-w-[140px] truncate">{displayName}</span>
          </div>
          <button onClick={handleSignOut} className="btn-secondary !px-3 !py-2 text-sm">Sign out</button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 content">
        <div className="mx-auto max-w-5xl">
          {createOpen && (
            <div className="fixed inset-0 z-30 bg-[#121b38]/60 flex items-center justify-center p-4">
              <div className="card w-full max-w-lg p-6 sm:p-7 relative">
                <button
                  onClick={() => setCreateOpen(false)}
                  className="absolute top-4 right-4 rounded-full p-1 text-ink-mute hover:text-ink"
                  aria-label="Close"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" />
                  </svg>
                </button>
                <h2 className="text-lg font-bold tracking-tight">Add a lead</h2>
                <p className="mt-1 text-sm text-ink-soft">Add a new enquiry to your workspace.</p>
                <form onSubmit={createLead} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="field">
                      <span>Customer name</span>
                      <input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Pat Morris" />
                    </div>
                    <div className="field">
                      <span>Service</span>
                      <div className="flex flex-wrap gap-2">
                        {serviceOptions.map((s) => (
                          <button
                            key={s.name}
                            type="button"
                            onClick={() => setForm({ ...form, service: s.name })}
                            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                              form.service === s.name ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink'
                            }`}
                          >
                            {s.name}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, service: '' })}
                          className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                            !form.service ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink'
                          }`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="field">
                      <span>Phone</span>
                      <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01234 567890" />
                    </div>
                    <div className="field">
                      <span>Email</span>
                      <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="pat@morris.co.uk" />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="field">
                      <span>Company</span>
                      <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Morris Plumbing" />
                    </div>
                    <div className="field">
                      <span>Source</span>
                      <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                        {sourceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="field">
                      <span>Location</span>
                      <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Leeds" />
                    </div>
                    <div className="field">
                      <span>Estimated value (USD)</span>
                      <input type="number" inputMode="decimal" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} placeholder="1200" />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="field">
                      <span>Stage</span>
                      <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                        {stageOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <span>Priority</span>
                      <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                        {priorityOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <span>Notes</span>
                    <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any details from the enquiry." />
                  </div>
                  <div className="border-t border-line pt-4">
                    <p className="text-sm font-semibold text-ink mb-2">Set a follow-up (optional)</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="field">
                        <span>Follow-up date</span>
                        <input type="date" value={form.follow_date} onChange={(e) => setForm({ ...form, follow_date: e.target.value })} />
                      </div>
                      <div className="field">
                        <span>Method</span>
                        <select value={form.follow_method} onChange={(e) => setForm({ ...form, follow_method: e.target.value })}>
                          {followMethodOptions.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="field mt-2">
                      <span>Note</span>
                      <input value={form.follow_note} onChange={(e) => setForm({ ...form, follow_note: e.target.value })} placeholder="Confirm the quote" />
                    </div>
                  </div>
                  {error && <p className="form-error" role="alert">{error}</p>}
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">Cancel</button>
                    <button type="submit" disabled={busy} className="btn-primary">
                      {busy ? 'Saving…' : 'Save lead'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {selected ? (
            /* Lead detail */
            <div className="flex flex-col gap-5">
              <button
                onClick={() => setSelectedId(null)}
                className="text-sm font-semibold text-brand-700 hover:text-brand-800"
              >
                ← Back to leads
              </button>
              <div className="card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={selected.customer_name} />
                    <div>
                      <h2 className="text-lg font-bold tracking-tight">{selected.customer_name}</h2>
                      <p className="text-sm text-ink-mute">{selected.service || 'Service not added'}</p>
                    </div>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    selected.stage === 'Won' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                    selected.stage === 'Lost' ? 'border-red-200 bg-red-50 text-red-700' :
                    selected.stage === 'Quote sent' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                    selected.stage === 'Qualified' ? 'border-violet-200 bg-violet-50 text-violet-700' :
                    selected.stage === 'Contacted' ? 'border-blue-200 bg-blue-50 text-blue-700' :
                    'border-line bg-wash text-ink'
                  }`}>
                    {selected.stage}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="field"><span>Phone</span><p className="text-sm text-ink">{selected.phone || '—'}</p></div>
                  <div className="field"><span>Email</span><p className="text-sm text-ink">{selected.email || '—'}</p></div>
                  <div className="field"><span>Company</span><p className="text-sm text-ink">{selected.company || '—'}</p></div>
                  <div className="field"><span>Source</span><p className="text-sm text-ink">{selected.source || '—'}</p></div>
                  <div className="field"><span>Location</span><p className="text-sm text-ink">{selected.location || '—'}</p></div>
                  <div className="field"><span>Estimated value</span><p className="text-sm text-ink">{selected.estimated_value ? `$${Number(selected.estimated_value).toLocaleString()}` : '—'}</p></div>
                  <div className="field sm:col-span-2"><span>Notes</span><p className="text-sm text-ink-soft whitespace-pre-wrap">{selected.notes || 'No notes yet.'}</p></div>
                </div>
                {selected.history && Array.isArray(selected.history) && selected.history.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-ink mb-2">History</p>
                    <ol className="space-y-2 border-l border-line pl-4">
                      {selected.history.map((h, i) => (
                        <li key={i} className="relative">
                          <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white" />
                          <p className="text-xs font-semibold uppercase tracking-wide text-ink-mute">{h.when || `Update ${i + 1}`}</p>
                          <p className="text-sm text-ink-soft">{h.text || '—'}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                <div className="mt-5 flex justify-end gap-3 border-t border-line pt-4">
                  <button onClick={deleteLead} disabled={busy} className="btn-secondary !px-4">Delete lead</button>
                </div>
              </div>
            </div>
          ) : (
            /* Dashboard */
            <>
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">{workspaceName}</h1>
                  <p className="text-sm text-ink-soft">{activeCount} active leads · {dueToday} due today</p>
                </div>
                <button onClick={() => setCreateOpen(true)} className="btn-primary">+ New lead</button>
              </div>

              {/* Metrics */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
                {[
                  { label: 'Active leads', value: activeCount, tone: 'brand' },
                  { label: 'Due today', value: dueToday, tone: 'brand' },
                  { label: 'Overdue', value: overdue, tone: overdue > 0 ? 'warning' : 'brand' },
                  { label: 'Pipeline value', value: pipelineValue, tone: 'brand', format: 'currency' },
                  { label: 'Won value', value: wonValue, tone: 'green', format: 'currency' },
                ].map((m) => (
                  <div key={m.label} className="card p-4 sm:p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-mute">{m.label}</p>
                    <p className={`mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight ${
                      m.tone === 'brand' ? 'text-ink' : m.tone === 'warning' ? 'text-amber-600' : 'text-emerald-700'
                    }`}>
                      {m.format === 'currency' ? `$${Number(m.value).toLocaleString()}` : m.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Leads */}
                <div className="card p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h2 className="text-base font-bold tracking-tight">Leads</h2>
                    <div className="relative">
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search leads…"
                        className="search w-full"
                      />
                    </div>
                  </div>
                  <div className="filters flex flex-wrap gap-1 mb-4">
                    {['All', 'New', 'Contacted', 'Qualified', 'Quote sent', 'Won', 'Lost'].map((s) => (
                      <button
                        key={s}
                        onClick={() => setFilter(s)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          filter === s ? 'bg-brand-600 text-white' : 'bg-white text-ink border border-line hover:border-brand-300'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div className="lead-list">
                    {shown.length === 0 ? (
                      <div className="text-center py-8 text-sm text-ink-mute">
                        {leads.length === 0 ? 'No leads yet. Add your first enquiry.' : 'No leads match your search.'}
                      </div>
                    ) : (
                      shown.map((lead) => (
                        <button
                          key={lead.id}
                          onClick={() => setSelectedId(lead.id)}
                          className="lead-card w-full text-left"
                        >
                          <div className="flex items-center gap-3">
                            <Avatar name={lead.customer_name} />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-ink truncate">{lead.customer_name}</p>
                              <p className="text-sm text-ink-mute truncate">{lead.service || 'Service not added'} · {lead.source || 'No source'}</p>
                            </div>
                            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
                              lead.stage === 'Won' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                              lead.stage === 'Lost' ? 'border-red-200 bg-red-50 text-red-700' :
                              lead.stage === 'Quote sent' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                              lead.stage === 'Qualified' ? 'border-violet-200 bg-violet-50 text-violet-700' :
                              lead.stage === 'Contacted' ? 'border-blue-200 bg-blue-50 text-blue-700' :
                              'border-line bg-wash text-ink'
                            }`}>
                              {lead.stage}
                            </span>
                          </div>
                          {lead.estimated_value && (
                            <p className="mt-2 text-sm font-semibold text-ink">${Number(lead.estimated_value).toLocaleString()}</p>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* Follow-ups */}
                <div className="card p-5 sm:p-6">
                  <h2 className="text-base font-bold tracking-tight mb-4">Follow-ups</h2>
                  <div className="flex gap-1 mb-4">
                    {(['All', 'Today', 'Overdue'] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setFollowFilter(tab)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          followFilter === tab ? 'bg-brand-600 text-white' : 'bg-white text-ink border border-line hover:border-brand-300'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {openFollowUps.map((f) => {
                      const lead = leadFor(f.lead_id);
                      const isOverdue = f.due_at.slice(0, 10) < today();
                      return (
                        <div key={f.id} className="flex items-center gap-3 rounded-lg border border-line bg-white p-3">
                          <div className={`rounded-full w-9 h-9 flex items-center justify-center ${isOverdue ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-700'}`}>
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M12 8v4l2.5 2.5M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">{lead ? lead.customer_name : 'Unknown lead'}</p>
                            <p className="text-xs text-ink-mute truncate">{f.note || `${f.method} · ${lead?.service || 'Follow-up'}`}</p>
                          </div>
                          <div className="text-right">
                            <p className={`text-xs font-semibold ${isOverdue ? 'text-red-600' : 'text-ink'}`}>
                              {f.due_at.slice(0, 10) === today() ? 'Today' : new Date(f.due_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </p>
                            <button
                              onClick={() => completeFollowUp(f)}
                              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {openFollowUps.length === 0 && (
                      <div className="text-center py-6 text-sm text-ink-mute">
                        {followUps.filter((f) => !f.completed_at).length === 0
                          ? 'Nothing scheduled. Set a follow-up from a lead.'
                          : 'No follow-ups in this view.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-20 border-t border-line bg-white sm:hidden">
        <div className="flex justify-around py-2">
          {[
            { label: 'Leads', icon: 'M3 7h14M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7M3 7l6 6 6-6', active: true },
            { label: 'Follow-ups', icon: 'M12 8v4l2.5 2.5M12 3a9 9 0 1 0 9 9', active: false },
            { label: 'Account', icon: 'M8 11h9.5a4.5 4.5 0 1 1 0 9H10M13 16.5h6.5', active: false },
          ].map((item) => (
            <button key={item.label} className="flex flex-col items-center gap-0.5 py-1 text-xs text-ink-mute">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              {item.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
