/**
 * Google helpers for the Inbox & Calendar view.
 * Access is granted by the signed-in user through Supabase identity linking.
 * The short-lived Google access token comes from the Supabase session.
 * No Google client secret lives in this app.
 */

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/calendar.events',
].join(' ');

export class GoogleTokenError extends Error {
  constructor() {
    super('Google access expired');
    this.name = 'GoogleTokenError';
  }
}

export type InboxEmail = {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  date: string;
  unread: boolean;
};

export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  location: string;
  attendees: string[];
  htmlLink: string;
};

async function googleJson(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) throw new GoogleTokenError();
  if (!res.ok) {
    let message = `Google returned an error (${res.status}).`;
    try {
      const body = await res.json();
      if (body?.error?.message) message = String(body.error.message);
    } catch {
      // Keep the status message when the body is not JSON.
    }
    throw new Error(message);
  }
  return res.json();
}

export async function fetchInboxEmails(token: string, max = 10): Promise<InboxEmail[]> {
  const listUrl =
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${max}` +
    `&q=${encodeURIComponent('in:inbox')}`;
  const list = await googleJson(listUrl, token);
  const ids: string[] = (list?.messages || []).map((m: any) => m.id).filter(Boolean);

  const details = await Promise.all(
    ids.map((id) =>
      googleJson(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}` +
          '?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date',
        token
      )
    )
  );

  return details.map((msg: any) => {
    const headers: any[] = msg.payload?.headers || [];
    const header = (name: string) =>
      headers.find((h) => String(h.name).toLowerCase() === name.toLowerCase())?.value || '';
    const fromRaw: string = header('From');
    const match = fromRaw.match(/^(.*)<([^>]+)>$/);
    let fromName = match ? match[1].trim().replace(/^"|"$/g, '') : fromRaw.trim();
    const fromEmail = (match ? match[2] : fromRaw).trim();
    if (!fromName) fromName = fromEmail;
    return {
      id: String(msg.id),
      fromName,
      fromEmail,
      subject: header('Subject') || '(No subject)',
      snippet: msg.snippet || '',
      date: msg.internalDate
        ? new Date(Number(msg.internalDate)).toISOString()
        : header('Date'),
      unread: Array.isArray(msg.labelIds) ? msg.labelIds.includes('UNREAD') : false,
    };
  });
}

export async function fetchUpcomingEvents(token: string, daysAhead = 21): Promise<CalendarEvent[]> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + daysAhead);
  const params = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '20',
  });
  const data = await googleJson(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    token
  );
  return (data?.items || [])
    .filter((e: any) => e.status !== 'cancelled')
    .map((e: any) => ({
      id: String(e.id),
      title: e.summary || '(No title)',
      start: e.start?.dateTime || e.start?.date || '',
      end: e.end?.dateTime || e.end?.date || '',
      allDay: Boolean(e.start?.date && !e.start?.dateTime),
      location: e.location || '',
      attendees: (e.attendees || []).map((a: any) => a.email).filter(Boolean),
      htmlLink: e.htmlLink || '',
    }));
}

export async function createCalendarEvent(
  token: string,
  input: { title: string; description?: string; date: string }
) {
  const start = new Date(`${input.date}T09:00:00`);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  return googleJson('https://www.googleapis.com/calendar/v3/calendars/primary/events', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      summary: input.title,
      description: input.description || '',
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
    }),
  });
}
