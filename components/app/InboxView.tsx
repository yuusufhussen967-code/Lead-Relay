'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Lead, FollowUp, dateKey, dueLabel } from '@/lib/app-types';
import {
  GOOGLE_SCOPES,
  InboxEmail,
  CalendarEvent,
  GoogleTokenError,
  fetchInboxEmails,
  fetchUpcomingEvents,
  createCalendarEvent,
} from '@/lib/google';

function eventDay(ev: CalendarEvent) {
  if (!ev.start) return '—';
  const d = ev.allDay ? new Date(`${ev.start}T00:00:00`) : new Date(ev.start);
  if (Number.isNaN(d.getTime())) return ev.start;
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function eventTime(ev: CalendarEvent) {
  if (ev.allDay || !ev.start) return 'All day';
  const d = new Date(ev.start);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function mailDay(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function InboxView({
  session,
  leads,
  followUps,
  onSelectLead,
  onCreateLead,
  onAddFollowUp,
}: {
  session: Session | null;
  leads: Lead[];
  followUps: FollowUp[];
  onSelectLead: (id: string) => void;
  onCreateLead: (values: Record<string, unknown>) => Promise<void> | void;
  onAddFollowUp: (leadId: string, due: string, method: string, note: string) => Promise<void> | void;
}) {
  const token = session?.provider_token || '';
  const googleIdentity = session?.user?.identities?.find((i) => i.provider === 'google');
  const googleEmail =
    (googleIdentity?.identity_data as any)?.email || session?.user?.email || '';

  const [emails, setEmails] = useState<InboxEmail[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [acting, setActing] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setErr('');
    try {
      const [mail, cal] = await Promise.all([
        fetchInboxEmails(token),
        fetchUpcomingEvents(token),
      ]);
      setEmails(mail);
      setEvents(cal);
    } catch (caught) {
      if (caught instanceof GoogleTokenError) {
        setErr('Google access has expired. Click Reconnect Google to see your inbox and calendar again.');
      } else {
        setErr(caught instanceof Error ? caught.message : 'Could not load your Google data.');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  async function connectGoogle() {
    if (!supabase) return;
    setErr('');
    setMsg('');
    const { data, error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: {
        scopes: GOOGLE_SCOPES,
        redirectTo: `${window.location.origin}/app`,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
          include_granted_scopes: 'true',
        },
      },
    });
    if (error) {
      setErr(error.message);
      return;
    }
    if (data?.url) window.location.assign(data.url);
  }

  function leadForEmail(email: string) {
    const key = (email || '').trim().toLowerCase();
    if (!key) return undefined;
    return leads.find((l) => l.email && l.email.trim().toLowerCase() === key && !l.archived);
  }

  function leadForEvent(ev: CalendarEvent) {
    for (const attendee of ev.attendees) {
      const found = leadForEmail(attendee);
      if (found) return found;
    }
    return undefined;
  }

  function addLeadFromEmail(mail: InboxEmail) {
    setMsg('');
    setErr('');
    onCreateLead({
      customer_name: mail.fromName || mail.fromEmail,
      phone: '',
      email: mail.fromEmail,
      company: '',
      service: '',
      source: 'Email',
      location: '',
      estimated_value: '',
      notes: `Email: ${mail.subject}`,
      stage: 'New',
      priority: 'Normal',
      assigned_to: null,
    });
  }

  async function addReminderFromEvent(ev: CalendarEvent, lead: Lead) {
    setActing(ev.id);
    setErr('');
    setMsg('');
    try {
      const day = dateKey(ev.start);
      await onAddFollowUp(lead.id, day, 'Other', `From calendar: ${ev.title}`);
      setMsg(`Reminder set for ${lead.customer_name} on ${eventDay(ev)}.`);
    } finally {
      setActing('');
    }
  }

  async function addFollowUpToCalendar(item: FollowUp) {
    if (!token) return;
    const lead = leads.find((l) => l.id === item.lead_id);
    setActing(item.id);
    setErr('');
    setMsg('');
    try {
      await createCalendarEvent(token, {
        title: `Follow up: ${lead ? lead.customer_name : 'Lead'}`,
        description: `${item.method} follow-up${item.note ? `: ${item.note}` : ''}`,
        date: dateKey(item.due_at),
      });
      setMsg(`Added ${lead ? lead.customer_name : 'the follow-up'} to Google Calendar.`);
    } catch (caught) {
      if (caught instanceof GoogleTokenError) {
        setErr('Google access has expired. Click Reconnect Google and try again.');
      } else {
        setErr(caught instanceof Error ? caught.message : 'Could not add the event to Google Calendar.');
      }
    } finally {
      setActing('');
    }
  }

  const openFollowUps = followUps
    .filter((f) => !f.completed_at)
    .slice()
    .sort((a, b) => a.due_at.localeCompare(b.due_at))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inbox &amp; Calendar</h1>
          <p className="text-sm text-ink-soft">
            Connect Gmail and Google Calendar. See customer emails and meetings next to your leads.
          </p>
        </div>
        {token && (
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={loading} className="btn-secondary">
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        )}
      </div>

      {err && (
        <div className="form-error" role="alert">
          {err}
          {/manual linking|provider is not enabled|not enabled/i.test(err) && (
            <span className="block mt-1 text-xs">
              Ask the workspace owner to turn on Google in Supabase Auth and enable manual linking.
            </span>
          )}
        </div>
      )}
      {msg && (
        <div className="form-message" role="status">
          {msg}
        </div>
      )}

      {!token ? (
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight">Connect Google</h2>
          <p className="mt-1 text-sm text-ink-soft">
            LeadRelay can read your Gmail inbox and see and add Google Calendar events. You grant access on Google's own page, and you can remove it at any time.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-ink-soft">
            <li>• Gmail: read recent inbox messages. LeadRelay cannot send or delete email.</li>
            <li>• Calendar: see your events and add follow-up events.</li>
          </ul>
          {googleIdentity && !token ? (
            <p className="mt-4 text-sm text-amber-700">
              You are linked, but Google did not send a fresh access token. Click below to grant access again.
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={connectGoogle} className="btn-primary">
              {googleIdentity ? 'Reconnect Google' : 'Connect Google'}
            </button>
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              Manage Google access
            </a>
          </div>
          {googleEmail && (
            <p className="mt-3 text-xs text-ink-mute">Signed in account: {googleEmail}</p>
          )}
        </div>
      ) : (
        <>
          <div className="card p-4 sm:p-5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                G
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  Google connected <span className="font-normal text-ink-mute">· {googleEmail}</span>
                </p>
                <p className="text-xs text-ink-mute">Reads Gmail inbox and Google Calendar. Tokens stay in your own session.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={connectGoogle} className="btn-secondary">Reconnect</button>
              <a
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                Revoke access
              </a>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Gmail inbox */}
            <div className="card p-5 sm:p-6">
              <h2 className="text-base font-bold tracking-tight">Recent emails</h2>
              <p className="text-xs text-ink-mute mt-0.5">Last 10 messages in your Gmail inbox.</p>
              <div className="mt-4 space-y-2">
                {loading && emails.length === 0 ? (
                  <p className="text-sm text-ink-mute py-6 text-center">Loading emails…</p>
                ) : emails.length === 0 ? (
                  <p className="text-sm text-ink-mute py-6 text-center">No emails found.</p>
                ) : (
                  emails.map((mail) => {
                    const lead = leadForEmail(mail.fromEmail);
                    return (
                      <div key={mail.id} className="rounded-lg border border-line bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">
                              {mail.unread && <span className="inline-block w-2 h-2 rounded-full bg-brand-600 mr-1.5 align-middle" />}
                              {mail.fromName}
                            </p>
                            <p className="text-xs text-ink-mute truncate">{mail.fromEmail}</p>
                          </div>
                          <span className="text-xs text-ink-mute shrink-0">{mailDay(mail.date)}</span>
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-ink truncate">{mail.subject}</p>
                        {mail.snippet && (
                          <p className="mt-0.5 text-xs text-ink-soft line-clamp-2">{mail.snippet}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {lead ? (
                            <button
                              onClick={() => onSelectLead(lead.id)}
                              className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:border-brand-300"
                            >
                              Lead: {lead.customer_name} →
                            </button>
                          ) : (
                            <button
                              onClick={() => addLeadFromEmail(mail)}
                              className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:border-brand-300"
                            >
                              Add as lead
                            </button>
                          )}
                          {lead?.email && (
                            <a
                              href={`mailto:${lead.email}`}
                              className="text-xs font-semibold text-brand-700 hover:text-brand-800"
                            >
                              Reply
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Calendar */}
            <div className="card p-5 sm:p-6">
              <h2 className="text-base font-bold tracking-tight">Upcoming calendar events</h2>
              <p className="text-xs text-ink-mute mt-0.5">Next 3 weeks from your Google Calendar.</p>
              <div className="mt-4 space-y-2">
                {loading && events.length === 0 ? (
                  <p className="text-sm text-ink-mute py-6 text-center">Loading events…</p>
                ) : events.length === 0 ? (
                  <p className="text-sm text-ink-mute py-6 text-center">No upcoming events.</p>
                ) : (
                  events.map((ev) => {
                    const lead = leadForEvent(ev);
                    return (
                      <div key={ev.id} className="rounded-lg border border-line bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">{ev.title}</p>
                            <p className="text-xs text-ink-mute">
                              {eventDay(ev)} · {eventTime(ev)}
                              {ev.location ? ` · ${ev.location}` : ''}
                            </p>
                          </div>
                          {ev.htmlLink && (
                            <a
                              href={ev.htmlLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold text-brand-700 hover:text-brand-800 shrink-0"
                            >
                              Open
                            </a>
                          )}
                        </div>
                        {ev.attendees.length > 0 && (
                          <p className="mt-1 text-xs text-ink-soft truncate">
                            With: {ev.attendees.slice(0, 3).join(', ')}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {lead ? (
                            <>
                              <button
                                onClick={() => onSelectLead(lead.id)}
                                className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:border-brand-300"
                              >
                                Lead: {lead.customer_name} →
                              </button>
                              <button
                                onClick={() => addReminderFromEvent(ev, lead)}
                                disabled={acting === ev.id}
                                className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:border-brand-300 disabled:opacity-50"
                              >
                                {acting === ev.id ? 'Saving…' : 'Add reminder'}
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-ink-mute">No matching lead.</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Send follow-ups to Calendar */}
          <div className="card p-5 sm:p-6">
            <h2 className="text-base font-bold tracking-tight">Add follow-ups to Google Calendar</h2>
            <p className="text-xs text-ink-mute mt-0.5">
              Each event is a 30-minute slot at 9:00 on the follow-up date.
            </p>
            {openFollowUps.length === 0 ? (
              <p className="text-sm text-ink-mute py-5 text-center">No open follow-ups.</p>
            ) : (
              <div className="mt-4 space-y-2">
                {openFollowUps.map((f) => {
                  const lead = leads.find((l) => l.id === f.lead_id);
                  return (
                    <div key={f.id} className="flex items-center gap-3 rounded-lg border border-line bg-white p-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {lead ? lead.customer_name : 'Unknown lead'}
                        </p>
                        <p className="text-xs text-ink-mute truncate">
                          {f.note || `${f.method} follow-up`} · {dueLabel(f.due_at)}
                        </p>
                      </div>
                      <button
                        onClick={() => addFollowUpToCalendar(f)}
                        disabled={acting === f.id}
                        className="btn-secondary !px-3 !py-1.5 text-xs shrink-0"
                      >
                        {acting === f.id ? 'Adding…' : 'Add to Calendar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
