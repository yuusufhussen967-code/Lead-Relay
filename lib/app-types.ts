export type Stage =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Quote sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export type Priority = 'Low' | 'Normal' | 'High' | 'Urgent';

export type Lead = {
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
  stage: Stage;
  priority: Priority;
  archived: boolean;
  assigned_to: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  history: Array<{ when?: string; text?: string }>;
  local_id: string | null;
};

export type FollowUp = {
  id: string;
  lead_id: string;
  workspace_id: string;
  due_at: string;
  method: string;
  note: string;
  assigned_to: string | null;
  completed_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Activity = {
  id: string;
  workspace_id: string;
  lead_id: string;
  actor_id: string | null;
  kind: string;
  description: string;
  created_at: string;
};

export type Workspace = {
  id: string;
  name: string;
  industry: string;
  team_size: string;
  created_by: string;
};

export type Member = {
  workspace_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  display_name: string;
};

export type View = 'dashboard' | 'pipeline' | 'leads' | 'followups' | 'reports' | 'inbox' | 'settings';

export const STAGES: Stage[] = [
  'New', 'Contacted', 'Qualified', 'Quote sent', 'Negotiation', 'Won', 'Lost',
];

export const PRIORITIES: Priority[] = ['Low', 'Normal', 'High', 'Urgent'];

export const SERVICES = [
  'Roofing', 'Plumbing', 'Electrical', 'HVAC', 'Cleaning',
  'Landscaping', 'Construction', 'Other',
];

export const SOURCES = [
  'Phone call', 'Website form', 'Walk-in', 'Referral', 'Social media', 'Other',
];

export const FOLLOW_METHODS = ['Call', 'Message', 'Email', 'Site visit', 'Other'];

export const dateKey = (value: string | Date) => {
  // Date-only strings (for example 2027-01-05) are already a local date key.
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = typeof value === 'string' ? new Date(value) : value;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const today = () => dateKey(new Date());

export const addDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return dateKey(d);
};

export const dueLabel = (dueAt: string) => {
  const k = dateKey(dueAt);
  const t = today();
  if (k === t) return 'Today';
  const date = new Date(dueAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return k < t ? `Overdue · ${date}` : date;
};

export const money = (value: number | null, code = 'USD') =>
  value == null
    ? '—'
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(value);

export const initialsOf = (value: string) =>
  value.trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || '?';

export const AVATAR_COLORS = ['#356BFF', '#7750F8', '#11A5B5', '#13A574', '#E8A008'];