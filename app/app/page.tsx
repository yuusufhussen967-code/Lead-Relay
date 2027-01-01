'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Session } from '@supabase/supabase-js';
import {
  Lead, FollowUp, Activity, Workspace, Member, View, Stage, Priority,
  STAGES, today, dateKey, addDays, dueLabel, money, initialsOf, AVATAR_COLORS,
} from '@/lib/app-types';
import { Avatar } from '@/components/app/Avatar';
import { StageBadge, PriorityBadge } from '@/components/app/Badges';
import { Sidebar } from '@/components/app/Sidebar';
import LeadFormModal from '@/components/app/LeadFormModal';
import { PipelineView } from '@/components/app/PipelineView';
import { ReportsView } from '@/components/app/ReportsView';
import { InboxView } from '@/components/app/InboxView';

function ErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export default function WebAppPage() {
  const router = useRouter();
  const { session, loading: authLoading, signOut } = useAuth();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [profileName, setProfileName] = useState('');
  const [view, setView] = useState<View>('dashboard');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editLead, setEditLead] = useState<Lead | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | Stage>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'value' | 'updated'>('newest');
  const [followFilter, setFollowFilter] = useState<'Open' | 'Today' | 'Overdue' | 'Done'>('Open');
  const [noteText, setNoteText] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);

  // settings
  const [settingsName, setSettingsName] = useState('');
  const [settingsIndustry, setSettingsIndustry] = useState('');
  const [settingsTeamSize, setSettingsTeamSize] = useState('');
  const [settingsProfile, setSettingsProfile] = useState('');
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingsMessage, setSettingsMessage] = useState('');

  const user = session?.user;
  const displayName = profileName || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Your account';

  // config check
  useEffect(() => {
    if (!supabase) {
      setError('The LeadRelay backend is not configured. Add your Supabase URL and anon key to the environment.');
    }
  }, []);

  // auth gate
  useEffect(() => {
    if (!authLoading && !session) router.push('/sign-in');
  }, [authLoading, session, router]);

  // load workspace + data
  useEffect(() => {
    if (!session || !supabase) return;
    let active = true;
    const load = async () => {
      const db = supabase!;
      setBusy(true);
      setError('');
      try {
        // profile
        const { data: profile } = await db
          .from('profiles')
          .select('display_name')
          .eq('id', session.user.id)
          .maybeSingle();
        if (profile?.display_name) setProfileName(profile.display_name);

        // membership
        const { data: membership, error: memberError } = await db
          .from('workspace_members')
          .select('workspace_id')
          .eq('user_id', session.user.id)
          .limit(1);
        if (memberError) throw memberError;
        let workspaceId = (membership as any)?.[0]?.workspace_id as string | undefined;

        if (!workspaceId) {
          const proposed = `${profile?.display_name || user?.email?.split('@')[0] || 'My'}'s workspace`.slice(0, 120);
          const { data: newId, error: createError } = await db.rpc('create_workspace', { workspace_name: proposed });
          if (createError) throw createError;
          workspaceId = newId as string;
        }

        // workspace
        const { data: ws, error: wsError } = await db
          .from('workspaces')
          .select('id,name,industry,team_size,created_by')
          .eq('id', workspaceId)
          .single();
        if (wsError) throw wsError;
        const w = ws as any;
        setWorkspace({ id: w.id, name: w.name, industry: w.industry || '', team_size: w.team_size || '', created_by: w.created_by });

        // members
        const { data: mems } = await db
          .from('workspace_members')
          .select('workspace_id,user_id,role,joined_at')
          .eq('workspace_id', workspaceId);
        const memberRows = (mems || []) as any[];
        const ids = memberRows.map((m) => m.user_id);
        let nameMap: Record<string, string> = {};
        if (ids.length) {
          const { data: profs } = await db
            .from('profiles')
            .select('id,display_name')
            .in('id', ids);
          (profs || []).forEach((p: any) => { nameMap[p.id] = p.display_name || ''; });
        }
        setMembers(memberRows.map((m) => ({
          workspace_id: m.workspace_id,
          user_id: m.user_id,
          role: m.role,
          joined_at: m.joined_at,
          display_name: nameMap[m.user_id] || m.user_id.slice(0, 8),
        })));

        // leads
        const { data: leadRows, error: leadError } = await db
          .from('leads')
          .select('*')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false });
        if (leadError) throw leadError;
        setLeads((leadRows || []) as Lead[]);

        // follow-ups
        const { data: followRows, error: followError } = await db
          .from('follow_ups')
          .select('*')
          .eq('workspace_id', workspaceId)
          .order('due_at', { ascending: true });
        if (followError) throw followError;
        setFollowUps((followRows || []) as FollowUp[]);

        // activities
        const { data: actRows } = await db
          .from('activities')
          .select('*')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
          .limit(200);
        setActivities((actRows || []) as Activity[]);
      } catch (caught) {
        setError(ErrorMessage(caught));
      } finally {
        if (active) setBusy(false);
      }
    };
    load();
    return () => { active = false; };
  }, [session, authLoading]);

  // sync settings form when workspace loads
  useEffect(() => {
    if (workspace) {
      setSettingsName(workspace.name);
      setSettingsIndustry(workspace.industry);
      setSettingsTeamSize(workspace.team_size);
    }
    if (profileName) setSettingsProfile(profileName);
  }, [workspace, profileName]);

  const selected = selectedId ? leads.find((l) => l.id === selectedId) ?? null : null;

  const shownLeads = useMemo(() => {
    const list = leads.filter((l) => {
      if (l.archived) return false;
      if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return `${l.customer_name} ${l.phone} ${l.email} ${l.service} ${l.source} ${l.company} ${l.location}`.toLowerCase().includes(q);
    });
    const sorted = [...list];
    if (sortBy === 'name') sorted.sort((a, b) => a.customer_name.localeCompare(b.customer_name));
    else if (sortBy === 'value') sorted.sort((a, b) => (Number(b.estimated_value) || 0) - (Number(a.estimated_value) || 0));
    else if (sortBy === 'updated') sorted.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    else sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return sorted;
  }, [leads, stageFilter, search, sortBy]);

  const openFollowUps = useMemo(
    () => followUps.filter((f) => !f.completed_at).slice().sort((a, b) => a.due_at.localeCompare(b.due_at)),
    [followUps]
  );
  const doneFollowUps = useMemo(() => followUps.filter((f) => f.completed_at), [followUps]);
  const todayKey = today();
  const overdueFollowUps = useMemo(() => openFollowUps.filter((f) => dateKey(f.due_at) < todayKey), [openFollowUps, todayKey]);
  const todayFollowUps = useMemo(() => openFollowUps.filter((f) => dateKey(f.due_at) === todayKey), [openFollowUps, todayKey]);
  const upcomingFollowUps = useMemo(() => openFollowUps.filter((f) => dateKey(f.due_at) > todayKey), [openFollowUps, todayKey]);

  const activeCount = leads.filter((l) => !['Won', 'Lost'].includes(l.stage) && !l.archived).length;
  const dueToday = todayFollowUps.length;
  const overdue = overdueFollowUps.length;
  const pipelineValue = leads.filter((l) => !['Won', 'Lost'].includes(l.stage) && !l.archived).reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);
  const wonValue = leads.filter((l) => l.stage === 'Won').reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    STAGES.forEach((s) => { counts[s] = 0; });
    leads.filter((l) => !l.archived).forEach((l) => { counts[l.stage] = (counts[l.stage] || 0) + 1; });
    return counts;
  }, [leads]);

  function openCreate() {
    setError('');
    setNotice('');
    setCreateOpen(true);
  }

  async function createLead(values: any) {
    if (!supabase || !user || !workspace) return;
    const db = supabase;
    setBusy(true);
    setError('');
    let lead: Lead | null = null;
    try {
      const payload = {
        workspace_id: workspace.id,
        created_by: user.id,
        customer_name: values.customer_name.trim(),
        phone: (values.phone || '').trim(),
        email: (values.email || '').trim(),
        company: (values.company || '').trim(),
        service: (values.service || '').trim(),
        source: values.source || 'Phone call',
        location: (values.location || '').trim(),
        estimated_value: values.estimated_value ? Number(values.estimated_value) : null,
        currency_code: 'USD',
        notes: (values.notes || '').trim(),
        stage: values.stage || 'New',
        priority: values.priority || 'Normal',
        assigned_to: values.assigned_to || null,
      };
      const { data, error: insertError } = await db.from('leads').insert(payload).select('*').single();
      if (insertError) throw insertError;
      lead = data as Lead;
    } catch (caught) {
      setError(ErrorMessage(caught));
      setBusy(false);
      return;
    }

    // Show the saved lead right away in the leads list and on the dashboard.
    const created = lead;
    setLeads((items) => [created, ...items]);
    setCreateOpen(false);
    setSearch('');
    setStageFilter('All');
    setSelectedId(null);
    setView('leads');
    setNotice(`${created.customer_name} saved to leads.`);
    setBusy(false);

    // Side records must not undo or duplicate the saved lead.
    const { error: activityError } = await db.from('activities').insert({
      workspace_id: workspace.id,
      lead_id: created.id,
      actor_id: user.id,
      kind: 'lead_created',
      description: `Lead created: ${created.customer_name}`,
    });
    if (activityError) setError(`Lead saved, but its activity log did not save: ${activityError.message}`);

    if (values.follow_date) {
      const { data: followData, error: followError } = await db.from('follow_ups').insert({
        workspace_id: workspace.id,
        lead_id: created.id,
        created_by: user.id,
        due_at: new Date(`${values.follow_date}T09:00:00`).toISOString(),
        method: values.follow_method,
        note: values.follow_note,
      }).select('*').single();
      if (followError) {
        setError(`Lead saved, but its follow-up did not save: ${followError.message}`);
      } else if (followData) {
        setFollowUps((items) => [...items, followData as FollowUp]);
      }
    }
  }

  async function updateLead(values: any) {
    if (!supabase || !workspace || !editLead) return;
    const db = supabase;
    setBusy(true);
    setError('');
    try {
      const payload = {
        customer_name: values.customer_name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        company: values.company.trim(),
        service: values.service.trim(),
        source: values.source,
        location: values.location.trim(),
        estimated_value: values.estimated_value ? Number(values.estimated_value) : null,
        stage: values.stage,
        priority: values.priority,
        notes: values.notes.trim(),
        assigned_to: values.assigned_to || null,
      };
      const { data, error: updateError } = await db
        .from('leads')
        .update(payload)
        .eq('id', editLead.id)
        .eq('workspace_id', workspace.id)
        .select('*')
        .single();
      if (updateError) throw updateError;
      const updated = data as Lead;
      setLeads((items) => items.map((l) => (l.id === updated.id ? updated : l)));

      if (updated.stage !== editLead.stage) {
        await db.from('activities').insert({
          workspace_id: workspace.id,
          lead_id: updated.id,
          actor_id: user!.id,
          kind: 'stage_changed',
          description: `Stage changed from ${editLead.stage} to ${updated.stage}`,
        });
      }
      setEditLead(null);
    } catch (caught) {
      setError(ErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function deleteLead() {
    if (!supabase || !workspace || !selectedId) return;
    const db = supabase;
    if (!window.confirm('Delete this lead and its follow-ups? This cannot be undone.')) return;
    setBusy(true);
    setError('');
    try {
      const { error: delError } = await db.from('leads').delete().eq('id', selectedId).eq('workspace_id', workspace.id);
      if (delError) throw delError;
      setLeads((items) => items.filter((l) => l.id !== selectedId));
      setFollowUps((items) => items.filter((f) => f.lead_id !== selectedId));
      setSelectedId(null);
    } catch (caught) {
      setError(ErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function archiveLead(lead: Lead) {
    if (!supabase || !workspace) return;
    const db = supabase;
    const { data, error: e } = await db
      .from('leads')
      .update({ archived: !lead.archived })
      .eq('id', lead.id)
      .eq('workspace_id', workspace.id)
      .select('*')
      .single();
    if (e) { setError(e.message); return; }
    setLeads((items) => items.map((l) => (l.id === lead.id ? (data as Lead) : l)));
  }

  async function changeStage(lead: Lead, stage: Stage) {
    if (!supabase || !workspace || lead.stage === stage) return;
    const db = supabase;
    const previous = lead.stage;
    const { data, error: e } = await db
      .from('leads')
      .update({ stage })
      .eq('id', lead.id)
      .eq('workspace_id', workspace.id)
      .select('*')
      .single();
    if (e) { setError(e.message); return; }
    setLeads((items) => items.map((l) => (l.id === lead.id ? (data as Lead) : l)));
    if (user) {
      const { data: act, error: ae } = await db.from('activities').insert({
        workspace_id: workspace.id,
        lead_id: lead.id,
        actor_id: user.id,
        kind: 'stage_changed',
        description: `Stage changed from ${previous} to ${stage}`,
      }).select('*').single();
      if (!ae && act) setActivities((items) => [act as Activity, ...items]);
    }
    setNotice(`${lead.customer_name} moved to ${stage}.`);
  }

  async function logCallOutcome(lead: Lead, outcome: string, nextStage?: Stage) {
    if (!supabase || !workspace || !user) return;
    const db = supabase;
    const { data, error: e } = await db.from('activities').insert({
      workspace_id: workspace.id,
      lead_id: lead.id,
      actor_id: user.id,
      kind: 'call',
      description: `Call outcome: ${outcome}`,
    }).select('*').single();
    if (e) { setError(e.message); return; }
    setActivities((items) => [data as Activity, ...items]);
    const rank: Record<Stage, number> = { New: 0, Contacted: 1, Qualified: 2, 'Quote sent': 3, Negotiation: 4, Won: 5, Lost: 5 };
    if (nextStage && rank[nextStage] > rank[lead.stage as Stage]) await changeStage(lead, nextStage);
    setNotice(`Call logged for ${lead.customer_name}: ${outcome}.`);
  }

  async function snoozeFollowUp(item: FollowUp, date: string) {
    if (!supabase || !workspace) return;
    const db = supabase;
    const stamp = new Date(`${date}T09:00:00`).toISOString();
    const { data, error: e } = await db
      .from('follow_ups')
      .update({ due_at: stamp })
      .eq('id', item.id)
      .eq('workspace_id', workspace.id)
      .select('*')
      .single();
    if (e) { setError(e.message); return; }
    setFollowUps((items) => items.map((f) => (f.id === item.id ? (data as FollowUp) : f)));
    setNotice(`Follow-up moved to ${new Date(stamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}.`);
  }

  function exportLeadsCsv() {
    const rows = leads.filter((l) => !l.archived);
    const header = ['Name', 'Phone', 'Email', 'Company', 'Service', 'Source', 'Location', 'Stage', 'Priority', 'Estimated value', 'Currency', 'Owner', 'Created', 'Notes'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const ownerName = (id: string | null) => members.find((m) => m.user_id === id)?.display_name || '';
    const lines = rows.map((l) => [
      l.customer_name, l.phone, l.email, l.company, l.service, l.source, l.location, l.stage, l.priority,
      l.estimated_value ?? '', l.currency_code, ownerName(l.assigned_to), new Date(l.created_at).toISOString(), l.notes,
    ].map(esc).join(','));
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leadrelay-leads-${today()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${rows.length} leads to CSV.`);
  }

  async function addNote() {
    if (!supabase || !workspace || !selected || !noteText.trim()) return;
    const db = supabase;
    setNoteBusy(true);
    try {
      const { data, error: e } = await db.from('activities').insert({
        workspace_id: workspace.id,
        lead_id: selected.id,
        actor_id: user!.id,
        kind: 'note',
        description: noteText.trim(),
      }).select('*').single();
      if (e) throw e;
      setActivities((items) => [data as Activity, ...items]);
      setNoteText('');
    } catch (caught) {
      setError(ErrorMessage(caught));
    } finally {
      setNoteBusy(false);
    }
  }

  async function addFollowUp(leadId: string, dueDate: string, method: string, note: string) {
    if (!supabase || !workspace || !user) return;
    const db = supabase;
    const { data, error: e } = await db.from('follow_ups').insert({
      workspace_id: workspace.id,
      lead_id: leadId,
      created_by: user.id,
      due_at: new Date(`${dueDate}T09:00:00`).toISOString(),
      method,
      note,
    }).select('*').single();
    if (e) { setError(e.message); return; }
    setFollowUps((items) => [...items, data as FollowUp]);
  }

  async function completeFollowUp(item: FollowUp) {
    if (!supabase || !workspace) return;
    const db = supabase;
    const stamp = new Date().toISOString();
    const { error: e } = await db.from('follow_ups').update({ completed_at: stamp }).eq('id', item.id).eq('workspace_id', workspace.id);
    if (e) { setError(e.message); return; }
    setFollowUps((items) => items.map((f) => (f.id === item.id ? { ...f, completed_at: stamp } : f)));
    if (user) {
      await db.from('activities').insert({
        workspace_id: workspace.id,
        lead_id: item.lead_id,
        actor_id: user.id,
        kind: 'follow_up_done',
        description: `Follow-up completed: ${item.note || item.method}`,
      });
    }
  }

  async function reopenFollowUp(item: FollowUp) {
    if (!supabase || !workspace) return;
    const db = supabase;
    const { error: e } = await db.from('follow_ups').update({ completed_at: null }).eq('id', item.id).eq('workspace_id', workspace.id);
    if (e) { setError(e.message); return; }
    setFollowUps((items) => items.map((f) => (f.id === item.id ? { ...f, completed_at: null } : f)));
  }

  async function deleteFollowUp(item: FollowUp) {
    if (!supabase || !workspace) return;
    const db = supabase;
    if (!window.confirm('Delete this follow-up?')) return;
    const { error: e } = await db.from('follow_ups').delete().eq('id', item.id).eq('workspace_id', workspace.id);
    if (e) { setError(e.message); return; }
    setFollowUps((items) => items.filter((f) => f.id !== item.id));
  }

  async function saveSettings() {
    if (!supabase || !workspace) return;
    const db = supabase;
    setSettingsBusy(true);
    setSettingsError('');
    setSettingsMessage('');
    try {
      const { error: e1 } = await db
        .from('workspaces')
        .update({ name: settingsName.trim(), industry: settingsIndustry.trim(), team_size: settingsTeamSize.trim() })
        .eq('id', workspace.id);
      if (e1) throw e1;
      const { error: e2 } = await db
        .from('profiles')
        .update({ display_name: settingsProfile.trim() })
        .eq('id', user!.id);
      if (e2) throw e2;
      setWorkspace((w) => w ? { ...w, name: settingsName.trim(), industry: settingsIndustry.trim(), team_size: settingsTeamSize.trim() } : w);
      setProfileName(settingsProfile.trim());
      setSettingsMessage('Settings saved.');
    } catch (caught) {
      setSettingsError(ErrorMessage(caught));
    } finally {
      setSettingsBusy(false);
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
                The LeadRelay backend is not configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to the environment.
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
      <div className="flex min-h-screen items-center justify-center bg-wash">
        <div className="card p-8 text-center">
          <div className="brandmark mx-auto">L</div>
          <p className="mt-4 text-sm text-ink-soft">{busy ? 'Loading your workspace…' : 'Checking your session…'}</p>
        </div>
      </div>
    );
  }

  if (error && !busy && !workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-wash">
        <div className="card p-8 max-w-md text-center">
          <div className="brandmark mx-auto">L</div>
          <h1 className="mt-4 text-xl font-bold tracking-tight">Something went wrong</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{error}</p>
          <div className="mt-6 flex gap-3 justify-center">
            <button onClick={() => window.location.reload()} className="btn-primary">Retry</button>
            <button onClick={() => router.push('/')} className="btn-secondary">Back to the site</button>
          </div>
        </div>
      </div>
    );
  }

  const selectedLeadActivities = selected
    ? activities.filter((a) => a.lead_id === selected.id)
    : [];
  const selectedLeadFollowUps = selected
    ? followUps.filter((f) => f.lead_id === selected.id)
    : [];

  return (
    <div className="flex min-h-screen bg-wash">
      <Sidebar
        view={view}
        onChange={(v) => { setView(v); setSelectedId(null); }}
        workspaceName={workspace?.name || 'My workspace'}
        userName={displayName}
        onSignOut={handleSignOut}
      />

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white/90 backdrop-blur border-b border-line px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="brandmark">L</span>
          <p className="text-sm font-semibold text-ink truncate max-w-[160px]">{workspace?.name || 'My workspace'}</p>
        </div>
        <button onClick={handleSignOut} className="btn-secondary !px-3 !py-1.5 text-xs">Sign out</button>
      </div>

      <main className="flex-1 min-w-0 pt-14 lg:pt-0">
        <div className="content pb-24 lg:pb-10">
          {/* Error banner */}
          {error && (
            <div className="mb-4 form-error" role="alert">
              {error}
              <button onClick={() => setError('')} className="ml-3 text-xs underline">Dismiss</button>
            </div>
          )}

          {notice && (
            <div className="mb-4 form-message flex items-center justify-between gap-3" role="status">
              <span>{notice}</span>
              <button onClick={() => setNotice('')} className="text-xs font-semibold underline">Dismiss</button>
            </div>
          )}

          {/* Mobile tab bar */}
          <div className="lg:hidden flex gap-1 mb-4 overflow-x-auto pb-1">
            {([
              ['dashboard', 'Dashboard'],
              ['pipeline', 'Pipeline'],
              ['leads', 'Leads'],
              ['followups', 'Follow-ups'],
              ['reports', 'Analytics'],
              ['inbox', 'Inbox'],
              ['settings', 'Settings'],
            ] as [View, string][]).map(([v, label]) => (
              <button
                key={v}
                onClick={() => { setView(v); setSelectedId(null); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${view === v ? 'bg-brand-600 text-white' : 'bg-white text-ink border border-line'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {view === 'dashboard' && (
            <DashboardView
              workspaceName={workspace?.name || 'My workspace'}
              activeCount={activeCount}
              dueToday={dueToday}
              overdue={overdue}
              pipelineValue={pipelineValue}
              wonValue={wonValue}
              stageCounts={stageCounts}
              recentLeads={leads.filter((l) => !l.archived).slice(0, 6)}
              leads={leads}
              overdueFollowUps={overdueFollowUps}
              todayFollowUps={todayFollowUps}
              upcomingFollowUps={upcomingFollowUps.slice(0, 5)}
              onNewLead={openCreate}
              onSelectLead={(id: string) => { setSelectedId(id); setView('leads'); }}
              onCompleteFollowUp={completeFollowUp}
              onGoLeads={() => setView('leads')}
              onGoFollowUps={() => setView('followups')}
            />
          )}

          {view === 'pipeline' && (
            <PipelineView
              leads={leads}
              onNewLead={openCreate}
              onSelectLead={(id: string) => { setSelectedId(id); setView('leads'); }}
              onChangeStage={changeStage}
            />
          )}

          {view === 'leads' && !selected && (
            <LeadsView
              leads={shownLeads}
              total={leads.filter((l) => !l.archived).length}
              search={search}
              setSearch={setSearch}
              stageFilter={stageFilter}
              setStageFilter={setStageFilter}
              sortBy={sortBy}
              setSortBy={setSortBy}
              onNewLead={openCreate}
              onSelectLead={setSelectedId}
              onExport={exportLeadsCsv}
            />
          )}

          {view === 'leads' && selected && (
            <LeadDetailView
              lead={selected}
              activities={selectedLeadActivities}
              followUps={selectedLeadFollowUps}
              noteText={noteText}
              setNoteText={setNoteText}
              noteBusy={noteBusy}
              onAddNote={addNote}
              onEdit={() => setEditLead(selected)}
              onDelete={deleteLead}
              onArchive={() => archiveLead(selected)}
              onBack={() => setSelectedId(null)}
              onCompleteFollowUp={completeFollowUp}
              onReopenFollowUp={reopenFollowUp}
              onDeleteFollowUp={deleteFollowUp}
              onSnoozeFollowUp={snoozeFollowUp}
              onAddFollowUp={(due: string, method: string, note: string) => addFollowUp(selected.id, due, method, note)}
              members={members}
              onStageChange={changeStage}
              onLogCall={logCallOutcome}
            />
          )}

          {view === 'followups' && (
            <FollowUpsView
              leads={leads}
              filter={followFilter}
              setFilter={setFollowFilter}
              openFollowUps={openFollowUps}
              doneFollowUps={doneFollowUps}
              onComplete={completeFollowUp}
              onReopen={reopenFollowUp}
              onDelete={deleteFollowUp}
              onSnooze={snoozeFollowUp}
            />
          )}

          {view === 'reports' && (
            <ReportsView
              leads={leads}
              followUps={followUps}
              activities={activities}
              members={members}
              onGoLeads={() => { setView('leads'); setSelectedId(null); }}
            />
          )}

          {view === 'inbox' && (
            <InboxView
              session={session}
              leads={leads}
              followUps={followUps}
              onSelectLead={(id: string) => { setSelectedId(id); setView('leads'); }}
              onCreateLead={createLead}
              onAddFollowUp={addFollowUp}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              workspace={workspace}
              members={members}
              settingsName={settingsName}
              setSettingsName={setSettingsName}
              settingsIndustry={settingsIndustry}
              setSettingsIndustry={setSettingsIndustry}
              settingsTeamSize={settingsTeamSize}
              setSettingsTeamSize={setSettingsTeamSize}
              settingsProfile={settingsProfile}
              setSettingsProfile={setSettingsProfile}
              busy={settingsBusy}
              error={settingsError}
              message={settingsMessage}
              onSave={saveSettings}
              userEmail={user?.email || ''}
            />
          )}
        </div>
      </main>

      {/* Quick add button on phones */}
      <button
        onClick={openCreate}
        className="lg:hidden fixed bottom-5 right-5 z-30 btn-primary !rounded-full shadow-lg !px-5 !py-3"
        aria-label="New lead"
      >
        + New lead
      </button>

      <LeadFormModal
        open={createOpen}
        mode="create"
        busy={busy}
        error={error}
        members={members}
        existingLeads={leads}
        onClose={() => setCreateOpen(false)}
        onSubmit={createLead}
      />
      <LeadFormModal
        open={!!editLead}
        mode="edit"
        initial={editLead}
        busy={busy}
        error={error}
        members={members}
        existingLeads={leads}
        onClose={() => setEditLead(null)}
        onSubmit={updateLead}
      />
    </div>
  );
}

// ---------- Sub-views ----------

function DashboardView({ workspaceName, activeCount, dueToday, overdue, pipelineValue, wonValue, stageCounts, recentLeads, leads, overdueFollowUps, todayFollowUps, upcomingFollowUps, onNewLead, onSelectLead, onCompleteFollowUp, onGoLeads, onGoFollowUps }: any) {
  const leadFor = (id: string) => leads.find((l: Lead) => l.id === id);
  const totalOpen = overdueFollowUps.length + todayFollowUps.length + upcomingFollowUps.length;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{workspaceName}</h1>
          <p className="text-sm text-ink-soft">{activeCount} active leads · {dueToday} due today</p>
        </div>
        <button onClick={onNewLead} className="btn-primary">+ New lead</button>
      </div>

      {(overdue > 0 || dueToday > 0) && (
        <button
          onClick={onGoFollowUps}
          className={`w-full text-left rounded-xl border p-4 flex items-center gap-3 transition-colors ${
            overdue > 0 ? 'border-red-200 bg-red-50 hover:bg-red-100/70' : 'border-brand-200 bg-brand-50 hover:bg-brand-100/60'
          }`}
        >
          <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${overdue > 0 ? 'bg-red-100 text-red-600' : 'bg-brand-100 text-brand-700'}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 0 0-4-5.7V5a2 2 0 1 0-4 0v.3A6 6 0 0 0 6 11v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 0 1-6 0v-1m6 0H9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="flex-1 min-w-0">
            <span className={`block text-sm sm:text-base font-bold ${overdue > 0 ? 'text-red-700' : 'text-brand-800'}`}>
              {[overdue > 0 ? `${overdue} overdue` : '', dueToday > 0 ? `${dueToday} due today` : ''].filter(Boolean).join(' · ')}
            </span>
            <span className="block text-xs sm:text-sm text-ink-soft">Follow up now so no lead goes cold.</span>
          </span>
          <span className={`text-xs sm:text-sm font-semibold shrink-0 ${overdue > 0 ? 'text-red-700' : 'text-brand-700'}`}>Open reminders →</span>
        </button>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Active leads', value: activeCount },
          { label: 'Due today', value: dueToday },
          { label: 'Overdue', value: overdue, warn: overdue > 0 },
          { label: 'Pipeline value', value: money(pipelineValue), currency: true },
          { label: 'Won value', value: money(wonValue), currency: true, green: true },
        ].map((m) => (
          <div key={m.label} className="card p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-mute">{m.label}</p>
            <p className={`mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight ${m.warn ? 'text-amber-600' : m.green ? 'text-emerald-700' : 'text-ink'}`}>
              {m.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold tracking-tight">Pipeline</h2>
            <button onClick={onGoLeads} className="text-xs font-semibold text-brand-700 hover:text-brand-800">View all →</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {['New', 'Contacted', 'Qualified', 'Quote sent', 'Negotiation', 'Won', 'Lost'].map((s) => (
              <div key={s} className="rounded-lg border border-line bg-wash p-3 text-center">
                <p className="text-lg font-bold text-ink">{stageCounts[s] || 0}</p>
                <p className="text-[11px] font-medium text-ink-mute mt-0.5">{s}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold tracking-tight">Reminders</h2>
            <button onClick={onGoFollowUps} className="text-xs font-semibold text-brand-700 hover:text-brand-800">View all →</button>
          </div>
          {totalOpen === 0 ? (
            <p className="text-sm text-ink-mute py-6 text-center">No open reminders. Set one from a new lead.</p>
          ) : (
            <div className="space-y-4">
              {[
                { key: 'overdue', label: 'Overdue', items: overdueFollowUps, tone: 'red' },
                { key: 'today', label: 'Today', items: todayFollowUps, tone: 'brand' },
                { key: 'upcoming', label: 'Upcoming', items: upcomingFollowUps, tone: 'plain' },
              ].map((group) => group.items.length === 0 ? null : (
                <div key={group.key}>
                  <p className={`text-xs font-bold uppercase tracking-wide mb-2 ${
                    group.tone === 'red' ? 'text-red-700' : group.tone === 'brand' ? 'text-brand-700' : 'text-ink-mute'
                  }`}>
                    {group.label} ({group.items.length})
                  </p>
                  <div className="space-y-2">
                    {group.items.map((f: FollowUp) => {
                      const lead = leadFor(f.lead_id);
                      return (
                        <div
                          key={f.id}
                          className={`flex items-center gap-2 rounded-lg border p-2.5 ${
                            group.tone === 'red' ? 'border-red-200 bg-red-50/70' : group.tone === 'brand' ? 'border-brand-200 bg-brand-50/60' : 'border-line bg-white'
                          }`}
                        >
                          <button onClick={() => onSelectLead(f.lead_id)} className="flex-1 min-w-0 text-left">
                            <p className="text-sm font-semibold text-ink truncate">{lead ? lead.customer_name : 'Unknown lead'}</p>
                            <p className="text-xs text-ink-mute truncate">{f.note || `${f.method} follow-up`}</p>
                          </button>
                          <p className={`text-xs font-semibold shrink-0 ${group.tone === 'red' ? 'text-red-700' : group.tone === 'brand' ? 'text-brand-700' : 'text-ink-mute'}`}>
                            {dueLabel(f.due_at)}
                          </p>
                          <button
                            onClick={() => onCompleteFollowUp(f)}
                            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 shrink-0 px-1.5 py-1"
                            aria-label={`Mark follow-up for ${lead ? lead.customer_name : 'lead'} as done`}
                          >
                            Done
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold tracking-tight">Recent leads</h2>
          <button onClick={onGoLeads} className="text-xs font-semibold text-brand-700 hover:text-brand-800">View all →</button>
        </div>
        {recentLeads.length === 0 ? (
          <p className="text-sm text-ink-mute py-6 text-center">No leads yet. Add your first enquiry.</p>
        ) : (
          <div className="divide-y divide-line">
            {recentLeads.map((lead: Lead) => (
              <button
                key={lead.id}
                onClick={() => onSelectLead(lead.id)}
                className="w-full flex items-center gap-3 py-3 text-left hover:bg-wash/60 -mx-2 px-2 rounded-lg"
              >
                <Avatar name={lead.customer_name} small />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{lead.customer_name}</p>
                  <p className="text-xs text-ink-mute truncate">{lead.service || 'Service not added'} · {lead.source || 'No source'}</p>
                </div>
                <StageBadge stage={lead.stage} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function LeadsView({ leads, total, search, setSearch, stageFilter, setStageFilter, sortBy, setSortBy, onNewLead, onSelectLead, onExport }: any) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
          <p className="text-sm text-ink-soft">{total} active leads</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onExport} className="btn-secondary" title="Download all active leads as a CSV file">Export CSV</button>
          <button onClick={onNewLead} className="btn-primary">+ New lead</button>
        </div>
      </div>

      <div className="card p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="search flex-1">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, phone, email, service…" />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort leads"
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus:border-brand-400"
          >
            <option value="newest">Newest first</option>
            <option value="updated">Last updated</option>
            <option value="name">Name A–Z</option>
            <option value="value">Highest value</option>
          </select>
        </div>
        <div className="filters mt-3">
          {(['All', ...STAGES] as string[]).map((s) => (
            <button
              key={s}
              onClick={() => setStageFilter(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${stageFilter === s ? 'bg-brand-600 text-white' : 'bg-white text-ink border border-line hover:border-brand-300'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="card p-4 sm:p-5">
        {leads.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm text-ink-mute">{total === 0 ? 'No leads yet. Add your first enquiry.' : 'No leads match your search.'}</p>
            {total === 0 && <button onClick={onNewLead} className="btn-primary mt-4">+ New lead</button>}
          </div>
        ) : (
          <div className="space-y-2">
            {leads.map((lead: Lead) => (
              <button
                key={lead.id}
                onClick={() => onSelectLead(lead.id)}
                className="lead-card"
              >
                <Avatar name={lead.customer_name} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-ink truncate">{lead.customer_name}</p>
                    <PriorityBadge priority={lead.priority} />
                  </div>
                  <p className="text-sm text-ink-mute truncate">
                    {lead.service || 'Service not added'} · {lead.source || 'No source'}{lead.location ? ` · ${lead.location}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <StageBadge stage={lead.stage} />
                  {lead.estimated_value != null && (
                    <p className="text-xs font-semibold text-ink mt-1">{money(lead.estimated_value, lead.currency_code)}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function LeadDetailView({ lead, activities, followUps, noteText, setNoteText, noteBusy, onAddNote, onEdit, onDelete, onArchive, onBack, onCompleteFollowUp, onReopenFollowUp, onDeleteFollowUp, onSnoozeFollowUp, onAddFollowUp, members, onStageChange, onLogCall }: any) {
  const [followDate, setFollowDate] = useState('');
  const [followMethod, setFollowMethod] = useState('Call');
  const [followNote, setFollowNote] = useState('');

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="text-sm font-semibold text-brand-700 hover:text-brand-800">← Back to leads</button>

      <div className="card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar name={lead.customer_name} />
            <div>
              <h2 className="text-lg font-bold tracking-tight">{lead.customer_name}</h2>
              <p className="text-sm text-ink-mute">{lead.service || 'Service not added'}</p>
            </div>
          </div>
          <StageBadge stage={lead.stage} />
        </div>

        {(lead.phone || lead.email) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {lead.phone && <a href={`tel:${lead.phone}`} className="btn-secondary">Call</a>}
            {lead.phone && <a href={`sms:${lead.phone}`} className="btn-secondary">Text</a>}
            {lead.email && <a href={`mailto:${lead.email}`} className="btn-secondary">Email</a>}
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Phone', lead.phone || '—'],
            ['Email', lead.email || '—'],
            ['Company', lead.company || '—'],
            ['Source', lead.source || '—'],
            ['Location', lead.location || '—'],
            ['Estimated value', money(lead.estimated_value, lead.currency_code)],
            ['Priority', lead.priority],
            ['Owner', members?.find((m: Member) => m.user_id === lead.assigned_to)?.display_name || 'Unassigned'],
            ['Created', new Date(lead.created_at).toLocaleDateString()],
          ].map(([label, value]) => (
            <div key={label} className="field">
              <span>{label}</span>
              <p className="text-sm text-ink">{value}</p>
            </div>
          ))}
          <div className="field sm:col-span-2 lg:col-span-3">
            <span>Notes</span>
            <p className="text-sm text-ink-soft whitespace-pre-wrap">{lead.notes || 'No notes yet.'}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4">
          <button onClick={onEdit} className="btn-primary">Edit lead</button>
          <button onClick={onArchive} className="btn-secondary">{lead.archived ? 'Unarchive' : 'Archive'}</button>
          <button onClick={onDelete} className="btn-secondary !text-red-600 hover:!border-red-200">Delete lead</button>
        </div>

        <div className="mt-4 rounded-lg border border-line bg-wash p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-mute mb-2">Move stage</p>
          <div className="flex flex-wrap gap-2">
            {STAGES.map((s) => (
              <button
                key={s}
                onClick={() => onStageChange(lead, s)}
                disabled={lead.stage === s}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  lead.stage === s
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-line bg-white text-ink hover:border-brand-300'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-mute mt-3 mb-2">Log a call</p>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'No answer', stage: 'Contacted' as Stage },
              { label: 'Spoke', stage: 'Contacted' as Stage },
              { label: 'Quote sent', stage: 'Quote sent' as Stage },
            ].map((o) => (
              <button
                key={o.label}
                onClick={() => onLogCall(lead, o.label, o.stage)}
                className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand-300"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Follow-ups */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight mb-4">Follow-ups</h2>
          <div className="space-y-2 mb-4">
            {followUps.length === 0 ? (
              <p className="text-sm text-ink-mute py-4 text-center">No follow-ups yet.</p>
            ) : (
              followUps.map((f: FollowUp) => {
                const overdue = !f.completed_at && dateKey(f.due_at) < today();
                return (
                  <div key={f.id} className={`flex items-center gap-3 rounded-lg border p-3 ${f.completed_at ? 'border-line bg-wash opacity-60' : overdue ? 'border-red-200 bg-red-50/60' : 'border-line bg-white'}`}>
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center ${f.completed_at ? 'bg-emerald-50 text-emerald-700' : overdue ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-700'}`}>
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 8v4l2.5 2.5M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${f.completed_at ? 'line-through text-ink-mute' : 'text-ink'}`}>{f.note || `${f.method} follow-up`}</p>
                      <p className={`text-xs ${overdue ? 'text-red-600 font-semibold' : 'text-ink-mute'}`}>{f.method} · {dueLabel(f.due_at)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 justify-end">
                      {f.completed_at ? (
                        <button onClick={() => onReopenFollowUp(f)} className="text-xs font-semibold text-ink-mute hover:text-brand-700">Reopen</button>
                      ) : (
                        <>
                          <button onClick={() => onSnoozeFollowUp(f, addDays(1))} className="text-xs font-semibold text-brand-700 hover:text-brand-800">+1 day</button>
                          <button onClick={() => onSnoozeFollowUp(f, addDays(7))} className="text-xs font-semibold text-brand-700 hover:text-brand-800">+7 days</button>
                          <button onClick={() => onCompleteFollowUp(f)} className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">Done</button>
                        </>
                      )}
                      <button onClick={() => onDeleteFollowUp(f)} className="text-xs font-semibold text-red-600 hover:text-red-700">Delete</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-line pt-4">
            <p className="text-sm font-semibold text-ink mb-2">Add a follow-up</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="field">
                <span>Date</span>
                <div className="flex flex-wrap gap-2 mb-2">
                  {[
                    { label: 'Tomorrow', days: 1 },
                    { label: 'In 3 days', days: 3 },
                    { label: 'Next week', days: 7 },
                  ].map((p) => {
                    const d = addDays(p.days);
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setFollowDate(d)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          followDate === d ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <input type="date" min={today()} value={followDate} onChange={(e) => setFollowDate(e.target.value)} />
              </div>
              <div className="field">
                <span>Method</span>
                <select value={followMethod} onChange={(e) => setFollowMethod(e.target.value)}>
                  {['Call', 'Message', 'Email', 'Site visit', 'Other'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>
            <div className="field mt-2">
              <span>Note</span>
              <input value={followNote} onChange={(e) => setFollowNote(e.target.value)} placeholder="Confirm the quote" />
            </div>
            <button
              onClick={() => { if (followDate) { onAddFollowUp(followDate, followMethod, followNote); setFollowDate(''); setFollowNote(''); } }}
              disabled={!followDate}
              className={`btn w-full mt-3 ${!followDate ? 'btn-disabled' : 'btn-primary'}`}
            >
              Add follow-up
            </button>
          </div>
        </div>

        {/* Activity / history */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight mb-4">Activity</h2>
          <div className="flex gap-2 mb-4">
            <input
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note…"
              className="flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand-400"
            />
            <button
              onClick={onAddNote}
              disabled={noteBusy || !noteText.trim()}
              className={`btn ${noteBusy || !noteText.trim() ? 'btn-disabled' : 'btn-primary'} !px-4`}
            >
              {noteBusy ? '…' : 'Add'}
            </button>
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-sm text-ink-mute py-4 text-center">No activity yet.</p>
            ) : (
              activities.map((a: Activity) => (
                <div key={a.id} className="flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-brand-600 mt-2 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ink">{a.description}</p>
                    <p className="text-xs text-ink-mute mt-0.5">{new Date(a.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FollowUpsView({ leads, filter, setFilter, openFollowUps, doneFollowUps, onComplete, onReopen, onDelete, onSnooze }: any) {
  const leadFor = (id: string) => leads.find((l: Lead) => l.id === id);
  const todayKey = today();
  const overdueOpen = openFollowUps.filter((f: FollowUp) => dateKey(f.due_at) < todayKey);
  const todayOpen = openFollowUps.filter((f: FollowUp) => dateKey(f.due_at) === todayKey);
  const upcomingOpen = openFollowUps.filter((f: FollowUp) => dateKey(f.due_at) > todayKey);
  const tabs = [
    { key: 'Open', label: 'Open', count: openFollowUps.length },
    { key: 'Today', label: 'Today', count: todayOpen.length },
    { key: 'Overdue', label: 'Overdue', count: overdueOpen.length },
    { key: 'Done', label: 'Done', count: doneFollowUps.length },
  ] as const;

  const groups =
    filter === 'Done'
      ? [{ key: 'done', label: '', tone: 'plain', items: doneFollowUps as FollowUp[] }]
      : filter === 'Today'
        ? [{ key: 'today', label: '', tone: 'brand', items: todayOpen as FollowUp[] }]
        : filter === 'Overdue'
          ? [{ key: 'overdue', label: '', tone: 'red', items: overdueOpen as FollowUp[] }]
          : [
              { key: 'overdue', label: 'Overdue', tone: 'red', items: overdueOpen as FollowUp[] },
              { key: 'today', label: 'Today', tone: 'brand', items: todayOpen as FollowUp[] },
              { key: 'upcoming', label: 'Upcoming', tone: 'plain', items: upcomingOpen as FollowUp[] },
            ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Follow-ups</h1>
        <p className="text-sm text-ink-soft">
          <span className={overdueOpen.length > 0 ? 'font-semibold text-red-600' : ''}>{overdueOpen.length} overdue</span>
          {' · '}
          <span className={todayOpen.length > 0 ? 'font-semibold text-brand-700' : ''}>{todayOpen.length} due today</span>
          {' · '}
          {upcomingOpen.length} upcoming · {doneFollowUps.length} completed
        </p>
      </div>

      <div className="card p-4 sm:p-5">
        <div className="filters">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${filter === tab.key ? 'bg-brand-600 text-white' : 'bg-white text-ink border border-line hover:border-brand-300'}`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 || groups.every((g) => g.items.length === 0) ? (
        <div className="card p-4 sm:p-5">
          <p className="text-sm text-ink-mute py-8 text-center">
            {filter === 'Open' ? 'No open follow-ups. Set a reminder from a new lead.' : 'No follow-ups in this view.'}
          </p>
        </div>
      ) : (
        groups.map((group) => (
          <div key={group.key} className="card p-4 sm:p-5">
            {group.label && (
              <p className={`text-xs font-bold uppercase tracking-wide mb-3 ${
                group.tone === 'red' ? 'text-red-700' : group.tone === 'brand' ? 'text-brand-700' : 'text-ink-mute'
              }`}>
                {group.label} ({group.items.length})
              </p>
            )}
            <div className="space-y-2">
              {group.items.map((f: FollowUp) => {
                const lead = leadFor(f.lead_id);
                const overdue = !f.completed_at && dateKey(f.due_at) < todayKey;
                const isToday = !f.completed_at && dateKey(f.due_at) === todayKey;
                return (
                  <div
                    key={f.id}
                    className={`flex items-center gap-3 rounded-lg border p-3 ${
                      f.completed_at
                        ? 'border-line bg-wash opacity-70'
                        : overdue
                          ? 'border-red-200 bg-red-50/60'
                          : isToday
                            ? 'border-brand-200 bg-brand-50/60'
                            : 'border-line bg-white'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      f.completed_at ? 'bg-emerald-50 text-emerald-700' : overdue ? 'bg-red-100 text-red-600' : 'bg-brand-100 text-brand-700'
                    }`}>
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 8v4l2.5 2.5M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${f.completed_at ? 'line-through text-ink-mute' : 'text-ink'}`}>
                        {lead ? lead.customer_name : 'Unknown lead'}
                      </p>
                      <p className="text-xs text-ink-mute truncate">{f.note || `${f.method} follow-up`}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-xs font-semibold ${overdue ? 'text-red-700' : isToday ? 'text-brand-700' : 'text-ink-mute'}`}>
                        {f.completed_at ? `Done · ${new Date(f.completed_at).toLocaleDateString()}` : dueLabel(f.due_at)}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-1 justify-end">
                        {f.completed_at ? (
                          <button onClick={() => onReopen(f)} className="text-xs font-semibold text-ink-mute hover:text-brand-700">Reopen</button>
                        ) : (
                          <>
                            <button onClick={() => onSnooze(f, addDays(1))} className="text-xs font-semibold text-brand-700 hover:text-brand-800">+1 day</button>
                            <button onClick={() => onSnooze(f, addDays(7))} className="text-xs font-semibold text-brand-700 hover:text-brand-800">+7 days</button>
                            <button onClick={() => onComplete(f)} className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">Done</button>
                          </>
                        )}
                        <button onClick={() => onDelete(f)} className="text-xs font-semibold text-red-600 hover:text-red-700">Delete</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function SettingsView({ workspace, members, settingsName, setSettingsName, settingsIndustry, setSettingsIndustry, settingsTeamSize, setSettingsTeamSize, settingsProfile, setSettingsProfile, busy, error, message, onSave, userEmail }: any) {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-ink-soft">Manage your workspace and account.</p>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      {message && <div className="form-message" role="status">{message}</div>}

      <div className="card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold tracking-tight">Workspace</h2>
        <div className="field">
          <span>Workspace name</span>
          <input value={settingsName} onChange={(e) => setSettingsName(e.target.value)} />
        </div>
        <div className="field">
          <span>Industry / trade</span>
          <input value={settingsIndustry} onChange={(e) => setSettingsIndustry(e.target.value)} placeholder="Plumbing" />
        </div>
        <div className="field">
          <span>Team size</span>
          <input value={settingsTeamSize} onChange={(e) => setSettingsTeamSize(e.target.value)} placeholder="1-5" />
        </div>
        <button onClick={onSave} disabled={busy} className={`btn ${busy ? 'btn-disabled' : 'btn-primary'}`}>
          {busy ? 'Saving…' : 'Save workspace'}
        </button>
      </div>

      <div className="card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold tracking-tight">Your account</h2>
        <p className="text-xs text-ink-mute">{userEmail}</p>
        <div className="field">
          <span>Display name</span>
          <input value={settingsProfile} onChange={(e) => setSettingsProfile(e.target.value)} />
        </div>
        <button onClick={onSave} disabled={busy} className={`btn ${busy ? 'btn-disabled' : 'btn-primary'}`}>
          {busy ? 'Saving…' : 'Save account'}
        </button>
      </div>

      <div className="card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold tracking-tight">Team members</h2>
        {members.length === 0 ? (
          <p className="text-sm text-ink-mute">No members found.</p>
        ) : (
          <div className="space-y-2">
            {members.map((m: Member) => (
              <div key={m.user_id} className="flex items-center gap-3 rounded-lg border border-line bg-white p-3">
                <span className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">
                  {m.display_name.slice(0, 2).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{m.display_name}</p>
                  <p className="text-xs text-ink-mute capitalize">{m.role}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-ink-mute">Team invitations will be available in a future update.</p>
      </div>
    </div>
  );
}