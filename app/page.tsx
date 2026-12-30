'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Activity, ArrowUpRight, Building2, CalendarDays, Check, ChevronRight, CircleDollarSign, House, LogOut, Mail, MoreHorizontal, Phone, Plus, RefreshCw, Search, Snowflake, Sparkles, Trees, Users, Wrench, X, Zap } from 'lucide-react';
import { supabase, supabaseConfigured } from './supabase';
import './auth.css';

type LeadRow = {
  id: string; workspace_id: string; customer_name: string; phone: string; email: string;
  service: string; source: string; estimated_value: number | null; stage: string;
  priority: string; created_at: string; archived: boolean;
};
type FollowUpRow = {
  id: string; lead_id: string; workspace_id: string; due_at: string; method: string;
  note: string; completed_at: string | null;
};
type WorkspaceRow = { workspace_id: string; workspaces: { name: string } | null };
type AuthMode = 'login' | 'signup' | 'reset';
const statuses = ['All', 'New', 'Contacted', 'Qualified', 'Quote sent', 'Won', 'Lost'];
const serviceOptions = [
  { name: 'Roofing', icon: House, hint: 'Repairs & installs' },
  { name: 'Plumbing', icon: Wrench, hint: 'Pipes & fixtures' },
  { name: 'Electrical', icon: Zap, hint: 'Wiring & repairs' },
  { name: 'HVAC', icon: Snowflake, hint: 'Heating & cooling' },
  { name: 'Cleaning', icon: Sparkles, hint: 'Home & commercial' },
  { name: 'Landscaping', icon: Trees, hint: 'Outdoor projects' },
  { name: 'Construction', icon: Building2, hint: 'Build & renovate' },
  { name: 'Other', icon: Plus, hint: 'Another service' },
];
const today = () => new Date().toISOString().slice(0, 10);
const colors = ['#356BFF', '#7750F8', '#11A5B5', '#13A574', '#E8A008'];
const initialsOf = (value: string) => value.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase() || '?';
function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'Something went wrong. Please try again.'; }
function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const color = colors[(name.charCodeAt(0) || 0) % colors.length];
  return <span className={`avatar ${small ? 'small' : ''}`} style={{ background: color }}>{initialsOf(name)}</span>;
}

function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (!supabase) throw new Error('Supabase is not configured. Add the public URL and publishable key to .env.local, then restart the web app.');
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: name.trim() } } });
        if (authError) throw authError;
        if (!data.session) setMessage('Check your email to verify your account, then sign in.');
      } else if (mode === 'reset') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (authError) throw authError;
        setMessage('If an account exists for that email, a password reset link is on its way.');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
    } catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><section className="auth-card">
    <div className="auth-brand"><span className="brandmark">L</span><strong>LeadRelay</strong></div>
    <p className="eyebrow">Your home service workspace</p>
    <h1>{mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Welcome back'}</h1>
    <p className="auth-copy">Keep every enquiry, lead and follow-up moving in one secure workspace.</p>
    <form onSubmit={submit} className="auth-form">
      {mode === 'signup' && <label>Your name<input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Morgan" /></label>}
      <label>Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@business.com" /></label>
      {mode !== 'reset' && <label>Password<input required minLength={8} type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>}
      {mode === 'login' && <button type="button" className="auth-link forgot" onClick={() => { setMode('reset'); setError(''); setMessage(''); }}>Forgot password?</button>}
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-message" role="status">{message}</p>}
      <button className="primary auth-submit" disabled={busy || !supabaseConfigured}>{busy ? 'Please wait...' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}</button>
      {!supabaseConfigured && <p className="config-hint">Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>.</p>}
    </form>
    <div className="auth-switch">{mode === 'reset' ? <button className="auth-link" onClick={() => setMode('login')}>Back to sign in</button> : <>{mode === 'login' ? 'New to LeadRelay?' : 'Already have an account?'} <button className="auth-link" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setMessage(''); }}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></>}</div>
    <p className="auth-note">Accounts and workspace data are managed by Supabase. Your business records are protected by database access policies.</p>
  </section></main>;
}

export default function Page() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceId, setWorkspaceId] = useState('');
  const [workspaceName, setWorkspaceName] = useState('My workspace');
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([]);
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('Home');
  const [selectedId, setSelectedId] = useState('');
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [authError, setAuthError] = useState('');
  const [followTab, setFollowTab] = useState('Today');
  const [form, setForm] = useState({ customer_name: '', phone: '', email: '', service: '', source: 'Phone call', estimated_value: '', stage: 'New', priority: 'Normal', follow_date: '', follow_method: 'Call', follow_note: '' });
  const user = session?.user;
  const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Your account';

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setAuthError(sessionError.message);
      setSession(data.session); setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => { setSession(nextSession); setAuthError(''); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const loadWorkspace = useCallback(async (current: Session) => {
    if (!supabase) return;
    setBusy(true); setError('');
    try {
      const { data: membership, error: memberError } = await supabase.from('workspace_members').select('workspace_id, workspaces(name)').eq('user_id', current.user.id).limit(1);
      if (memberError) throw memberError;
      let id = (membership as unknown as WorkspaceRow[])[0]?.workspace_id;
      let name = (membership as unknown as WorkspaceRow[])[0]?.workspaces?.name || 'My workspace';
      if (!id) {
        const proposed = `${displayName}'s workspace`.slice(0, 120);
        const { data, error: createError } = await supabase.rpc('create_workspace', { workspace_name: proposed });
        if (createError) throw createError;
        id = data as string; name = proposed;
      }
      const [{ data: leadRows, error: leadsError }, { data: followRows, error: followError }] = await Promise.all([
        supabase.from('leads').select('id,workspace_id,customer_name,phone,email,service,source,estimated_value,stage,priority,created_at,archived').eq('workspace_id', id).order('created_at', { ascending: false }),
        supabase.from('follow_ups').select('id,lead_id,workspace_id,due_at,method,note,completed_at').eq('workspace_id', id).order('due_at', { ascending: true }),
      ]);
      if (leadsError) throw leadsError; if (followError) throw followError;
      setWorkspaceId(id); setWorkspaceName(name); setLeads((leadRows || []) as LeadRow[]); setFollowUps((followRows || []) as FollowUpRow[]);
    } catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  }, [displayName]);

  useEffect(() => { if (session) void loadWorkspace(session); else { setWorkspaceId(''); setLeads([]); setFollowUps([]); } }, [session, loadWorkspace]);
  const shown = useMemo(() => leads.filter((lead) => (filter === 'All' || lead.stage === filter) && `${lead.customer_name} ${lead.phone} ${lead.email} ${lead.service} ${lead.source}`.toLowerCase().includes(query.toLowerCase())), [leads, filter, query]);
  const current = leads.find((lead) => lead.id === selectedId) || null;
  const activeCount = leads.filter((lead) => !['Won', 'Lost'].includes(lead.stage) && !lead.archived).length;
  const dueToday = followUps.filter((item) => !item.completed_at && item.due_at.slice(0, 10) === today()).length;
  const overdue = followUps.filter((item) => !item.completed_at && item.due_at.slice(0, 10) < today()).length;
  const weekActivity = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = date.toLocaleDateString('en-CA');
    return { key, label: date.toLocaleDateString(undefined, { weekday: 'short' }), count: leads.filter((lead) => new Date(lead.created_at).toLocaleDateString('en-CA') === key).length };
  }), [leads]);
  const weeklyTotal = weekActivity.reduce((total, day) => total + day.count, 0);
  const weekMax = Math.max(1, ...weekActivity.map((day) => day.count));
  const pipelineValue = leads.filter((lead) => !['Won', 'Lost'].includes(lead.stage) && !lead.archived).reduce((sum, lead) => sum + (Number(lead.estimated_value) || 0), 0);
  const wonValue = leads.filter((lead) => lead.stage === 'Won').reduce((sum, lead) => sum + (Number(lead.estimated_value) || 0), 0);
  const stageCounts = ['New', 'Contacted', 'Qualified', 'Quote sent', 'Won'].map((stage) => ({ stage, count: leads.filter((lead) => lead.stage === stage && !lead.archived).length }));
  const sourceCounts = useMemo(() => {
    const totals = leads.reduce<Record<string, number>>((counts, lead) => {
      const source = lead.source?.trim() || 'Other';
      counts[source] = (counts[source] || 0) + 1;
      return counts;
    }, {});
    return Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [leads]);
  const leadFor = (id: string) => leads.find((lead) => lead.id === id);
  const openDetails = (id: string) => { setSelectedId(id); setTab('Details'); };

  async function createLead(event: FormEvent) {
    event.preventDefault(); if (!supabase || !user || !workspaceId || busy) return;
    setBusy(true); setError('');
    try {
      const payload = { workspace_id: workspaceId, created_by: user.id, customer_name: form.customer_name.trim(), phone: form.phone.trim(), email: form.email.trim(), service: form.service.trim(), source: form.source, estimated_value: form.estimated_value ? Number(form.estimated_value) : null, stage: form.stage, priority: form.priority };
      const { data, error: insertError } = await supabase.from('leads').insert(payload).select('id,workspace_id,customer_name,phone,email,service,source,estimated_value,stage,priority,created_at,archived').single();
      if (insertError) throw insertError;
      const lead = data as LeadRow;
      setLeads((items) => [lead, ...items]);
      if (form.follow_date) {
        const { data: followData, error: followError } = await supabase.from('follow_ups').insert({ workspace_id: workspaceId, lead_id: lead.id, created_by: user.id, due_at: new Date(`${form.follow_date}T09:00:00`).toISOString(), method: form.follow_method, note: form.follow_note }).select('id,lead_id,workspace_id,due_at,method,note,completed_at').single();
        if (followError) setError(`Lead saved, but its follow-up could not be saved: ${followError.message}`);
        else setFollowUps((items) => [...items, followData as FollowUpRow]);
      }
      setForm({ customer_name: '', phone: '', email: '', service: '', source: 'Phone call', estimated_value: '', stage: 'New', priority: 'Normal', follow_date: '', follow_method: 'Call', follow_note: '' }); setModal(false); setTab('Leads');
    } catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  }
  async function completeFollowUp(item: FollowUpRow) {
    if (!supabase) return;
    const stamp = new Date().toISOString(); setError('');
    const { error: updateError } = await supabase.from('follow_ups').update({ completed_at: stamp }).eq('id', item.id).eq('workspace_id', workspaceId);
    if (updateError) setError(updateError.message); else setFollowUps((items) => items.map((row) => row.id === item.id ? { ...row, completed_at: stamp } : row));
  }
  async function signOut() {
    if (!supabase) return; setError(''); const { error: signOutError } = await supabase.auth.signOut(); if (signOutError) setError(signOutError.message);
  }

  if (!authReady) return <main className="auth-page"><section className="auth-card"><div className="auth-brand"><span className="brandmark">L</span><strong>LeadRelay</strong></div><p className="auth-copy">Checking your session...</p></section></main>;
  if (!session) return <><AuthScreen />{authError && <p className="auth-toast" role="alert">{authError}</p>}</>;
  const followList = followUps.filter((item) => {
    const day = item.due_at.slice(0, 10);
    if (followTab === 'Completed') return Boolean(item.completed_at);
    if (item.completed_at) return false;
    if (followTab === 'Overdue') return day < today();
    if (followTab === 'Upcoming') return day > today();
    return day === today();
  });
  return <main className="app-shell">
    <aside className="rail"><div className="brand"><div className="brandmark">L</div><span>LeadRelay</span></div><div className="rail-label">WORKSPACE</div>{[['Home', House], ['Leads', Users], ['Follow-ups', CalendarDays], ['More', MoreHorizontal]].map(([label, Icon]: any) => <button key={label} className={`rail-link ${tab === label ? 'active' : ''}`} onClick={() => setTab(label)}><Icon size={19} />{label}</button>)}<button className="rail-create" onClick={() => setModal(true)}><Plus size={17} /> New lead</button><div className="rail-bottom"><div className="profile"><span className="profile-avatar">{initialsOf(displayName)}</span><div><b>{displayName}</b><small>{workspaceName}</small></div><button className="signout" onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button></div></div></aside>
    <section className="workspace"><header className="topbar"><div className="crumb">Workspace <ChevronRight size={15} /> <b>{tab === 'Details' ? 'Lead details' : tab}</b></div><button className={`iconbtn ${busy ? 'is-syncing' : ''}`} aria-label="Refresh workspace data" title="Refresh workspace data" onClick={() => session && void loadWorkspace(session)}><RefreshCw size={17} /></button></header>
      <div className="content">
        {error && <div className="inline-error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss"><X size={16} /></button></div>}
        {busy && <p className="sync-state">Syncing your workspace...</p>}
        {tab === 'Home' && <>
          <div className="dashboard-welcome"><div><p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · {workspaceName}</p><h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {displayName.split(' ')[0]}</h1><p className="welcome-copy">Here’s what’s happening with your opportunities today.</p></div><button className="primary" onClick={() => setModal(true)}><Plus size={18} /> Add lead</button></div>
          <div className="dashboard-metrics">
            <button className="metric-card metric-primary" onClick={() => { setTab('Leads'); setFilter('All'); }}><span>New leads · 30 days</span><strong>{leads.filter((lead) => Date.parse(lead.created_at) >= Date.now() - 30 * 86400000).length}</strong><small>Enquiries received recently</small></button>
            <button className="metric-card" onClick={() => { setTab('Leads'); setFilter('All'); }}><span>Open pipeline value</span><strong>{new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(pipelineValue)}</strong><small>{activeCount} active opportunities</small></button>
            <button className="metric-card" onClick={() => { setTab('Leads'); setFilter('Won'); }}><span>Won leads</span><strong>{leads.filter((lead) => lead.stage === 'Won' && !lead.archived).length}</strong><small>{new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(wonValue)} estimated value</small></button>
            <button className="metric-card" onClick={() => { setTab('Leads'); setFilter('All'); }}><span>Win rate</span><strong>{leads.filter((lead) => !lead.archived).length ? Math.round(leads.filter((lead) => lead.stage === 'Won' && !lead.archived).length / leads.filter((lead) => !lead.archived).length * 100) : 0}%</strong><small>Won from all leads</small></button>
            <button className="metric-card metric-attention" onClick={() => { setFollowTab(overdue ? 'Overdue' : 'Today'); setTab('Follow-ups'); }}><span>Follow-ups due</span><strong>{dueToday + overdue}</strong><small>{overdue} overdue · {dueToday} today</small></button>
          </div>
          <div className="dashboard-main-grid">
            <section className="panel dashboard-chart"><div className="panel-heading"><div><p className="eyebrow">Last 7 days</p><h2>Lead activity</h2></div><span className="chart-total">{weeklyTotal} new leads</span></div>{weeklyTotal ? <div className="activity-bars" role="img" aria-label={`New leads this week: ${weekActivity.map((day) => `${day.label} ${day.count}`).join(', ')}`}>{weekActivity.map((day) => <div className="activity-day" key={day.key}><span className="activity-count">{day.count || ''}</span><div className="activity-track"><i style={{ height: `${Math.max(7, day.count / weekMax * 100)}%` }} /></div><span className="activity-label">{day.label}</span></div>)}</div> : <div className="dashboard-chart-empty"><span className="chart-empty-mark"><Activity size={20} /></span><b>Your activity will show here</b><span>New enquiries will build this weekly view.</span></div>}</section>
            <section className="panel dashboard-stage"><div className="panel-heading"><div><p className="eyebrow">Opportunity health</p><h2>Pipeline by stage</h2></div><button className="textbtn" onClick={() => setTab('Leads')}>View leads</button></div>{stageCounts.filter((item) => item.stage !== 'Won').map((item) => <button className="stage-row" key={item.stage} onClick={() => { setFilter(item.stage); setTab('Leads'); }}><span className="stage-label"><i className={`stage-dot stage-${item.stage.toLowerCase().replaceAll(' ', '-')}`} />{item.stage}</span><b>{item.count}</b><span className="stage-track"><i style={{ width: `${item.count ? Math.max(7, item.count / Math.max(1, activeCount) * 100) : 0}%` }} /></span></button>)}{!activeCount && <p className="stage-empty">Add an enquiry to start building your pipeline.</p>}<div className="stage-footer"><span>Open value</span><b>{new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(pipelineValue)}</b></div></section>
          </div>
          <div className="dashboard-lower-grid">
            <section className="panel dashboard-list"><div className="panel-heading"><div><p className="eyebrow">Latest enquiries</p><h2>Recent leads</h2></div><button className="textbtn" onClick={() => setTab('Leads')}>View all</button></div>{leads.filter((lead) => !lead.archived).slice(0, 4).map((lead) => <button className="dashboard-lead-row" key={lead.id} onClick={() => openDetails(lead.id)}><Avatar name={lead.customer_name} small /><span className="dashboard-row-copy"><b>{lead.customer_name}</b><small>{lead.service || 'Service not added'}</small></span><span className={`stage-pill pill-${lead.stage.toLowerCase().replaceAll(' ', '-')}`}>{lead.stage}</span><ChevronRight size={16} /></button>)}{!leads.some((lead) => !lead.archived) && <div className="dashboard-empty"><b>No leads yet</b><span>Your first enquiry can start here.</span><button className="textbtn" onClick={() => setModal(true)}>Add a lead <ArrowUpRight size={14} /></button></div>}</section>
            <section className="panel dashboard-list"><div className="panel-heading"><div><p className="eyebrow">Keep the momentum</p><h2>Upcoming follow-ups</h2></div><button className="textbtn" onClick={() => setTab('Follow-ups')}>View all</button></div>{followUps.filter((item) => !item.completed_at).sort((a, b) => a.due_at.localeCompare(b.due_at)).slice(0, 4).map((item) => { const lead = leadFor(item.lead_id); return lead ? <button className="dashboard-follow-row" key={item.id} onClick={() => openDetails(lead.id)}><span className={`follow-date-mark ${item.due_at.slice(0, 10) < today() ? 'is-overdue' : ''}`}><CalendarDays size={16} /></span><span className="dashboard-row-copy"><b>{lead.customer_name}</b><small>{item.note || `${item.method} · ${lead.service || 'Follow-up'}`}</small></span><time>{item.due_at.slice(0, 10) === today() ? 'Today' : new Date(item.due_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time></button> : null; })}{!followUps.some((item) => !item.completed_at) && <div className="dashboard-empty"><b>Nothing scheduled</b><span>Schedule a follow-up from any lead.</span></div>}</section>
            <section className="panel dashboard-list"><div className="panel-heading"><div><p className="eyebrow">Highest estimated value</p><h2>Top opportunities</h2></div><button className="textbtn" onClick={() => setTab('Leads')}>Pipeline</button></div>{leads.filter((lead) => !lead.archived && !['Won', 'Lost'].includes(lead.stage)).sort((a, b) => (Number(b.estimated_value) || 0) - (Number(a.estimated_value) || 0)).slice(0, 4).map((lead) => <button className="dashboard-deal-row" key={lead.id} onClick={() => openDetails(lead.id)}><Avatar name={lead.customer_name} small /><span className="dashboard-row-copy"><b>{lead.customer_name}</b><small>{lead.service || 'Service not added'}</small></span><strong>{new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(lead.estimated_value) || 0)}</strong></button>)}{!leads.some((lead) => !lead.archived && !['Won', 'Lost'].includes(lead.stage)) && <div className="dashboard-empty"><b>No open opportunities</b><span>New leads appear here as they arrive.</span></div>}</section>
          </div>
          {sourceCounts.length > 0 && <section className="panel dashboard-sources"><div className="panel-heading"><div><p className="eyebrow">Where enquiries come from</p><h2>Lead sources</h2></div><span className="live-data"><i /> Workspace data</span></div><div className="dashboard-source-list">{sourceCounts.map(([source, count], index) => <div className="source-row" key={source}><span className={`source-dot source-${index}`} /><span>{source}</span><div className="source-track"><i style={{ width: `${count / Math.max(1, leads.length) * 100}%` }} /></div><b>{count}</b></div>)}</div></section>}
        </>}        {tab === 'Leads' && <>
          <div className="heading"><div><p className="eyebrow">{activeCount} active opportunities</p><h1>Your leads</h1></div><button className="primary" onClick={() => setModal(true)}><Plus size={18} /> Add lead</button></div>
          <label className="search"><Search size={18} /><input placeholder="Search name, phone, email, service or source" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <div className="filters">{statuses.map((value) => <button className={filter === value ? 'chosen' : ''} onClick={() => setFilter(value)} key={value}>{value}</button>)}</div>
          <div className="lead-list">{shown.map((lead) => <article className="lead-card" key={lead.id}><button className="lead-open" onClick={() => openDetails(lead.id)}><div className="lead-top"><Avatar name={lead.customer_name} /><div className="lead-id"><b>{lead.customer_name}</b><span>{lead.service || 'Service not added'}</span></div><span className={`status ${lead.stage.toLowerCase().replaceAll(' ', '-')}`}>{lead.stage}</span></div></button><div className="lead-meta"><span>Value <b>{lead.estimated_value == null ? 'Not set' : new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(lead.estimated_value)}</b></span><span>Source <b>{lead.source || 'Not set'}</b></span><span>Priority <b>{lead.priority}</b></span></div><div className="lead-actions"><button disabled={!lead.email} onClick={() => { if (lead.email) location.href = `mailto:${lead.email}`; }}><Mail size={15} /> Email</button><button disabled={!lead.phone} onClick={() => { if (lead.phone) location.href = `tel:${lead.phone}`; }}><Phone size={15} /> Call</button><button className="details" onClick={() => openDetails(lead.id)}>Details</button></div></article>)}{!shown.length && <section className="empty panel"><h2>{leads.length ? 'No leads match those filters' : 'No leads yet'}</h2><p>{leads.length ? 'Try another search or status.' : 'Your next customer could be one tap away.'}</p>{!leads.length && <button className="primary" onClick={() => setModal(true)}><Plus size={17} /> Add your first lead</button>}</section>}</div>
        </>}
        {tab === 'Follow-ups' && <>
          <div className="heading"><div><p className="eyebrow">Stay on top of every opportunity</p><h1>Follow-ups</h1></div><button className="primary" onClick={() => setModal(true)}><Plus size={18} /> Add lead & follow-up</button></div>
          <section className="follow-hero"><p>TODAY'S ACTION PLAN</p><h2>{dueToday + overdue} customer{dueToday + overdue === 1 ? '' : 's'} need attention</h2><span>{overdue} overdue · {dueToday} scheduled for today</span></section>
          <div className="follow-tabs">{['Today', 'Overdue', 'Upcoming', 'Completed'].map((value) => <button className={followTab === value ? 'chosen' : ''} key={value} onClick={() => setFollowTab(value)}>{value}<span>{followUps.filter((item) => { const day = item.due_at.slice(0, 10); return value === 'Completed' ? Boolean(item.completed_at) : !item.completed_at && (value === 'Overdue' ? day < today() : value === 'Upcoming' ? day > today() : day === today()); }).length}</span></button>)}</div>
          {followList.map((item) => { const lead = leadFor(item.lead_id); if (!lead) return null; return <section className="panel follow-row" key={item.id}><div className="follow-date"><b>{new Date(item.due_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</b><small>{new Date(item.due_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></div><Avatar name={lead.customer_name} small /><button className="follow-who" onClick={() => openDetails(lead.id)}><b>{lead.customer_name}</b><span>{lead.service || 'Service not added'} · {item.method}{item.note ? ` · ${item.note}` : ''}</span></button>{item.completed_at ? <span className="completed-label"><Check size={15} /> Completed</span> : <button className="done" onClick={() => void completeFollowUp(item)}><Check size={16} /> Mark done</button>}</section>; })}
          {!followList.length && <section className="empty panel"><h2>{followTab === 'Today' ? "You're all caught up." : followTab === 'Overdue' ? 'No overdue follow-ups.' : followTab === 'Upcoming' ? 'Nothing scheduled yet.' : 'No completed follow-ups yet.'}</h2><p>{followTab === 'Today' ? 'New actions will appear here when they are due.' : 'Schedule a follow-up from a new lead to keep the opportunity moving.'}</p></section>}
        </>}
        {tab === 'Details' && current && <>
          <div className="heading"><div><p className="eyebrow">{current.service || 'Lead details'}</p><h1>{current.customer_name}</h1></div><button className="secondary" onClick={() => setTab('Leads')}>Back to leads</button></div>
          <section className="detail-hero"><h2>{current.stage}</h2><p>Estimated value {current.estimated_value == null ? 'not set' : new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(current.estimated_value)}</p><div className="detail-sub">{current.priority} priority · Added {new Date(current.created_at).toLocaleDateString()}</div></section>
          <section className="panel detail-contact"><h2>Customer</h2><p>{current.phone || 'No phone number saved'}</p><p>{current.email || 'No email saved'}</p><p>Source: {current.source || 'Not set'}</p></section>
          <div className="section-heading"><h2>Follow-ups</h2><button className="textbtn" onClick={() => { setFollowTab('Upcoming'); setTab('Follow-ups'); }}>View all</button></div>
          {followUps.filter((item) => item.lead_id === current.id).map((item) => <section className="panel follow-row" key={item.id}><div className="follow-date"><b>{new Date(item.due_at).toLocaleDateString()}</b><small>{new Date(item.due_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></div><div className="follow-who"><b>{item.method}</b><span>{item.note || 'Follow up with customer'}</span></div>{item.completed_at ? <span className="completed-label"><Check size={15} /> Completed</span> : <button className="done" onClick={() => void completeFollowUp(item)}><Check size={16} /> Mark done</button>}</section>)}
        </>}
        {tab === 'More' && <><div className="heading"><div><p className="eyebrow">Account and workspace</p><h1>More</h1></div></div><section className="panel account-panel"><span className="profile-avatar large">{initialsOf(displayName)}</span><div><h2>{displayName}</h2><p>{user?.email ?? ''}</p><small>{workspaceName}</small></div><button className="secondary" onClick={signOut}><LogOut size={16} /> Sign out</button></section><section className="settings-group"><h2>Workspace</h2><div className="panel setting-row"><div><b>Business profile</b><span>Workspace details are managed in the mobile app for now.</span></div><span className="coming-soon">Available soon</span></div><div className="panel setting-row"><div><b>Team members</b><span>Invitations and roles are not enabled yet.</span></div><span className="coming-soon">Available soon</span></div></section><section className="settings-group"><h2>Account</h2><div className="panel setting-row"><div><b>Authentication</b><span>Secure email and password through Supabase Auth.</span></div><span className="secure-label">Connected</span></div></section></>}
      </div>
    </section>
    <nav className="bottom-nav">{[['Home', House], ['Leads', Users], ['Add', Plus], ['Follow-ups', CalendarDays], ['More', MoreHorizontal]].map(([label, Icon]: any) => <button onClick={() => label === 'Add' ? setModal(true) : setTab(label)} className={tab === label ? 'selected' : ''} key={label}><Icon size={19} /><span>{label}</span></button>)}</nav>
    {modal && <div className="overlay" onClick={() => !busy && setModal(false)}><form className="modal lead-modal" onSubmit={createLead} onClick={(event) => event.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">New opportunity</p><h2>Add a lead</h2></div><button type="button" className="close-modal" aria-label="Close" onClick={() => setModal(false)}><X size={19} /></button></div><p>Save the essentials now. You can add more details later.</p><label>Customer name<input required autoFocus maxLength={200} value={form.customer_name} onChange={(event) => setForm({ ...form, customer_name: event.target.value })} placeholder="e.g. Alex Morgan" /></label><div className="form-grid"><label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Phone number" /></label><label>Email<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email address" /></label></div><fieldset className="service-picker"><legend>What service do they need?</legend><p>Choose the closest match to get this enquiry organised.</p><div className="service-grid">{serviceOptions.map(({ name, icon: Icon, hint }) => { const selected = name === 'Other' ? form.service === 'Other' || form.service.startsWith('Other:') : form.service === name; return <button type="button" key={name} className={`service-choice ${selected ? 'selected' : ''}`} aria-pressed={selected} onClick={() => setForm({ ...form, service: name })}><span className="service-icon"><Icon size={19} strokeWidth={2} /></span><span className="service-copy"><b>{name}</b><small>{hint}</small></span>{selected && <Check className="service-check" size={16} />}</button>; })}</div>{(form.service === 'Other' || form.service.startsWith('Other:')) && <label className="other-service">Service name<input autoFocus value={form.service.startsWith('Other:') ? form.service.slice(6) : ''} onChange={(event) => setForm({ ...form, service: event.target.value.trim() ? `Other: ${event.target.value}` : 'Other' })} placeholder="e.g. Pest control" /></label>}</fieldset><div className="form-grid"><label>Lead source<select value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })}>{['Website', 'Phone call', 'Referral', 'Social media', 'Advertisement', 'Walk-in', 'Other'].map((value) => <option key={value}>{value}</option>)}</select></label><label>Estimated value<input type="number" min="0" step="0.01" value={form.estimated_value} onChange={(event) => setForm({ ...form, estimated_value: event.target.value })} placeholder="Optional" /></label><label>Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>{['Low', 'Normal', 'High', 'Urgent'].map((value) => <option key={value}>{value}</option>)}</select></label></div><div className="form-grid"><label>Follow-up date (optional)<input type="date" min={today()} value={form.follow_date} onChange={(event) => setForm({ ...form, follow_date: event.target.value })} /></label><label>Method<select value={form.follow_method} onChange={(event) => setForm({ ...form, follow_method: event.target.value })}>{['Call', 'Message', 'Email', 'Site visit', 'Other'].map((value) => <option key={value}>{value}</option>)}</select></label></div><label>Reminder note<input value={form.follow_note} onChange={(event) => setForm({ ...form, follow_note: event.target.value })} placeholder="What should you discuss?" /></label><div className="modal-actions"><button type="button" onClick={() => setModal(false)}>Cancel</button><button className="primary" disabled={busy}>{busy ? 'Saving...' : 'Create lead'}</button></div></form></div>}
  </main>;
}
