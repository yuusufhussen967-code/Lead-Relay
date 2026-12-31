/**
 * Product mockups drawn in the page (not photos).
 * They show the lead list, lead detail and follow-up queue described
 * in the product brief. Swap in real app screenshots when available.
 */

const rows = [
  {
    name: "Marta Ellis",
    job: "Boiler service",
    city: "Leeds",
    status: "New",
    tone: "bg-brand-50 text-brand-700 border-brand-200",
    due: "Call today",
    initials: "ME",
  },
  {
    name: "Dean Whitlock",
    job: "Bathroom refit quote",
    city: "York",
    status: "Quoted",
    tone: "bg-amber-50 text-amber-700 border-amber-200",
    due: "Follow up Thu",
    initials: "DW",
  },
  {
    name: "Hillside Lettings",
    job: "3 x electrical check",
    city: "Sheffield",
    status: "Booked",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    due: "Tue 9:00",
    initials: "HL",
  },
  {
    name: "Priya Nair",
    job: "Emergency leak",
    city: "Bradford",
    status: "Won",
    tone: "bg-brand-600 text-white border-brand-600",
    due: "Invoice sent",
    initials: "PN",
  },
];

const stages = [
  { label: "New", count: 8 },
  { label: "Contacted", count: 5 },
  { label: "Quoted", count: 6 },
  { label: "Booked", count: 3 },
];

export function DashboardMockup() {
  return (
    <div className="card overflow-hidden">
      {/* app chrome */}
      <div className="flex items-center gap-2 border-b border-line bg-wash px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="ml-3 truncate rounded-md bg-white px-3 py-1 text-[11px] text-ink-mute ring-1 ring-line">
          app.leadrelay.app/leads
        </span>
      </div>

      <div className="bg-white p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
              Northside Plumbing
            </p>
            <h3 className="mt-1 text-lg font-bold tracking-tight">Leads</h3>
          </div>
          <span className="rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white">
            + New lead
          </span>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {stages.map((s) => (
            <div
              key={s.label}
              className="rounded-lg border border-line bg-wash px-2 py-2 text-center"
            >
              <p className="text-base font-bold leading-none">{s.count}</p>
              <p className="mt-1 truncate text-[10px] font-medium text-ink-mute">
                {s.label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-line">
          <div className="hidden grid-cols-[1.6fr_1fr_0.8fr] gap-3 border-b border-line bg-wash px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-mute sm:grid">
            <span>Customer</span>
            <span>Next step</span>
            <span>Status</span>
          </div>
          <ul className="divide-y divide-line">
            {rows.map((r, i) => (
              <li
                key={r.name}
                className={`grid grid-cols-[1fr_auto] items-center gap-3 px-3 py-2.5 sm:grid-cols-[1.6fr_1fr_0.8fr] ${
                  i === 0 ? "bg-brand-50/50" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700">
                    {r.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">
                      {r.name}
                    </span>
                    <span className="block truncate text-[10px] text-ink-mute">
                      {r.job} · {r.city}
                    </span>
                  </span>
                </div>
                <span className="hidden text-[11px] text-ink-soft sm:block">
                  {r.due}
                </span>
                <span
                  className={`justify-self-end rounded-full border px-2 py-0.5 text-[10px] font-semibold ${r.tone}`}
                >
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function FollowUpCard() {
  return (
    <div className="card w-full max-w-xs p-4 shadow-lift">
      <div className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-50 text-brand-700">
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              d="M12 8v4l2.5 2.5M12 3a9 9 0 1 0 9 9"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </span>
        <p className="text-xs font-semibold">Due today</p>
        <span className="ml-auto rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
          3
        </span>
      </div>
      <ul className="mt-3 space-y-2.5">
        {[
          ["Dean Whitlock", "Quote follow-up"],
          ["Marta Ellis", "Confirm visit"],
          ["Ravi Shah", "Send estimate"],
        ].map(([name, task]) => (
          <li key={name} className="flex items-center gap-2.5">
            <span className="h-4 w-4 rounded border border-line" />
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-semibold">
                {name}
              </span>
              <span className="block truncate text-[10px] text-ink-mute">
                {task}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LeadDetailMockup() {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
            Lead
          </p>
          <h3 className="mt-1 text-lg font-bold tracking-tight">Dean Whitlock</h3>
          <p className="text-xs text-ink-mute">Bathroom refit · York</p>
        </div>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
          Quoted
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-line bg-wash p-2.5">
          <p className="text-[10px] uppercase tracking-wide text-ink-mute">
            Owner
          </p>
          <p className="mt-0.5 text-xs font-semibold">Sam (office)</p>
        </div>
        <div className="rounded-lg border border-line bg-wash p-2.5">
          <p className="text-[10px] uppercase tracking-wide text-ink-mute">
            Next contact
          </p>
          <p className="mt-0.5 text-xs font-semibold text-brand-700">Thu, 10:00</p>
        </div>
      </div>

      <ol className="mt-4 space-y-3 border-l border-line pl-4">
        {[
          ["Today", "Quote sent by email. Asked to confirm tiles."],
          ["Mon", "Site visit. Measured the ensuite."],
          ["Last week", "New enquiry from the website form."],
        ].map(([when, text]) => (
          <li key={text} className="relative">
            <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white" />
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-mute">
              {when}
            </p>
            <p className="text-[11px] leading-relaxed text-ink-soft">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
