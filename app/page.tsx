import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DashboardMockup, FollowUpCard, LeadDetailMockup } from "@/components/mockups";
import { FeatureIcon } from "@/components/FeatureIcon";
import { FAQ } from "@/components/FAQ";
import { plans, problems, features, steps, trades, storeLinks, site } from "@/lib/site";

function StoreBadge({
  platform,
  href,
}: {
  platform: "App Store" | "Google Play";
  href: string | null;
}) {
  const label =
    platform === "App Store" ? "Download on the App Store" : "Get it on Google Play";

  const inner = (
    <>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10">
        {platform === "App Store" ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M16.4 12.7c0-1.9 1.5-2.8 1.6-2.9-.9-1.3-2.3-1.5-2.8-1.5-1.2-.1-2.3.7-2.9.7-.6 0-1.5-.7-2.5-.7-1.3 0-2.4.7-3.1 1.9-1.3 2.3-.3 5.7.9 7.6.6.9 1.4 1.9 2.4 1.9 1 0 1.3-.6 2.5-.6s1.5.6 2.5.6c1 0 1.7-.9 2.3-1.8.7-1 1-2 1-2.1-.1 0-1.9-.7-1.9-2.9zM14.6 6.6c.5-.6.9-1.5.8-2.4-.8 0-1.8.5-2.4 1.2-.5.6-.9 1.5-.8 2.3.9.1 1.8-.5 2.4-1.1z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path d="M4 3.5 14.5 12 4 20.5V3.5Z" fill="#bfd6fe" />
            <path d="M4 3.5 17 11l-2.5 1L4 3.5Z" fill="#fff" />
            <circle cx="18" cy="12" r="1.4" fill="#93bbfd" />
          </svg>
        )}
      </span>
      <span className="text-left leading-tight">
        <span className="block text-[10px] uppercase tracking-wide opacity-70">
          {href ? "" : "Coming soon"}
        </span>
        <span className="block text-[13px] font-semibold">{label}</span>
      </span>
    </>
  );

  if (!href) {
    return (
      <span
        aria-disabled="true"
        title={`${platform} app is not published yet`}
        className="inline-flex cursor-not-allowed items-center gap-3 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-white/70"
      >
        {inner}
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-white transition-colors hover:bg-white/20"
    >
      {inner}
    </a>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true">
      <path
        d="m5 12.5 4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-brand-50 to-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-brand-200/40 blur-3xl"
          />
          <div className="container-page relative grid items-center gap-14 py-16 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-24">
            <div>
              <p className="eyebrow">Lead management for home service teams</p>
              <h1 className="mt-4 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
                Never lose another{" "}
                <span className="text-brand-600">lead</span>.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
                LeadRelay keeps every enquiry, customer detail and follow-up in
                one clear place. Your team stops chasing notes and starts
                winning the job.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/create-account" className="btn-primary !px-6 !py-3.5">
                  Start free
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  </svg>
                </Link>
                <a href="#how-it-works" className="btn-secondary !px-6 !py-3.5">
                  See how it works
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-mute">
                <span className="inline-flex items-center gap-1.5">
                  <Check /> Works in your browser
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check /> iOS and Android apps in progress
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check /> No setup fee
                </span>
              </div>
            </div>

            <div className="relative">
              <DashboardMockup />
              <div className="absolute -bottom-8 -left-4 hidden sm:block lg:-left-10">
                <FollowUpCard />
              </div>
            </div>
          </div>
        </section>

        {/* Trades strip */}
        <section className="border-b border-line bg-white py-6">
          <div className="container-page flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-mute">
            <span className="text-ink-soft">Built for</span>
            {trades.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </section>

        {/* Problem */}
        <section className="section bg-wash">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="eyebrow">The problem</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Most lost jobs are never lost on price.
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-ink-soft">
                They are lost in the gap between the first enquiry and the
                second call. Enquiries get forgotten. Follow-ups get delayed.
                Customer details end up in five different places.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {problems.map((p) => (
                <div key={p.title} className="card p-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                    {p.stat}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">
                    {p.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {p.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl2 border border-brand-200 bg-brand-600 p-7 text-white sm:flex-row sm:items-center sm:p-8">
              <div>
                <p className="text-lg font-semibold tracking-tight">
                  One list. One owner. One next step.
                </p>
                <p className="mt-1 text-sm text-brand-100">
                  That is the whole idea behind LeadRelay.
                </p>
              </div>
              <Link
                href="/create-account"
                className="btn bg-white !px-5 !py-3 text-brand-700 hover:bg-brand-50"
              >
                Create your account
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="section scroll-mt-20 bg-white">
          <div className="container-page">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="eyebrow">Features</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  Everything you need to keep a lead moving
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
                No bloated CRM. LeadRelay does the few things that win home
                service work, and does them on the job site and in the office.
              </p>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-xl2 border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="bg-white p-6 transition-colors hover:bg-wash">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <FeatureIcon name={f.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold tracking-tight">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                    {f.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product preview */}
        <section className="section border-y border-line bg-wash">
          <div className="container-page grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="eyebrow">In the product</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                The full history of every customer, on one screen
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-soft">
                Open a lead and see the status, the owner, the next contact date
                and every note that came before. Your team picks up the phone
                with the full story.
              </p>
              <ul className="mt-7 space-y-3.5">
                {[
                  "Lead status and stage in one glance",
                  "Next contact date on every lead",
                  "Notes, calls and quotes on a single timeline",
                  "The same data on web and mobile",
                ].map((line) => (
                  <li key={line} className="flex gap-2.5 text-sm text-ink-soft">
                    <Check />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <Link href="/create-account" className="btn-primary mt-8">
                Start free
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <LeadDetailMockup />
              <div className="hidden items-start xl:block">
                <div className="card overflow-hidden">
                  <div className="border-b border-line bg-wash px-4 py-2.5 text-[11px] font-semibold text-ink-soft">
                    Pipeline this week
                  </div>
                  <div className="space-y-3 p-4">
                    {[
                      ["New", 8, "w-[80%]"],
                      ["Contacted", 5, "w-[52%]"],
                      ["Quoted", 6, "w-[64%]"],
                      ["Booked", 3, "w-[34%]"],
                    ].map(([label, count, width]) => (
                      <div key={String(label)}>
                        <div className="flex justify-between text-[11px]">
                          <span className="font-medium text-ink-soft">{label}</span>
                          <span className="font-semibold text-ink">{count}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-brand-50">
                          <div className={`h-full rounded-full bg-brand-600 ${width}`} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-line px-4 py-3 text-[11px] text-ink-mute">
                    Sample data for illustration.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="section scroll-mt-20 bg-white">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="eyebrow">How it works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Three steps, then it is a habit
              </h2>
            </div>

            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <li key={s.step} className="relative rounded-xl2 border border-line bg-white p-7 shadow-card">
                  <span className="text-sm font-bold text-brand-600">{s.step}</span>
                  <h3 className="mt-3 text-lg font-semibold tracking-tight">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="section scroll-mt-20 border-y border-line bg-wash">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">Pricing</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Simple plans for real service teams
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-soft">
                Start with a free trial. Cancel when you like. Every plan
                includes the web app and the mobile apps.
              </p>
            </div>

            <div className="mt-12 grid items-start gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className={`relative rounded-xl2 border bg-white p-7 ${
                    plan.highlight
                      ? "border-brand-600 shadow-lift lg:-mt-3 lg:pb-10"
                      : "border-line shadow-card"
                  }`}
                >
                  {plan.highlight && (
                    <span className="absolute -top-3 left-7 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                      Most popular
                    </span>
                  )}
                  <h3 className="text-lg font-semibold tracking-tight">{plan.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{plan.summary}</p>
                  <p className="mt-5 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tracking-tight">
                      {plan.price}
                    </span>
                    <span className="text-sm text-ink-mute">{plan.period}</span>
                  </p>
                  <Link
                    href={plan.cta === "Talk to us" ? `mailto:${site.supportEmail}` : "/create-account"}
                    className={`mt-6 w-full ${plan.highlight ? "btn-primary" : "btn-secondary"}`}
                  >
                    {plan.cta}
                  </Link>
                  <ul className="mt-6 space-y-3 border-t border-line pt-6">
                    {plan.features.map((f) => (
                      <li key={f} className="flex gap-2.5 text-sm text-ink-soft">
                        <Check />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-ink-mute">
              Prices are shown in US dollars per month. Launch pricing is
              provisional and will be confirmed before billing starts.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="section scroll-mt-20 bg-white">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">FAQ</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Questions, answered
              </h2>
            </div>
            <FAQ />
          </div>
        </section>

        {/* Download */}
        <section id="download" className="scroll-mt-20 bg-white pb-20 sm:pb-24">
          <div className="container-page">
            <div className="overflow-hidden rounded-[1.75rem] bg-ink px-6 py-12 text-white sm:px-12 sm:py-14">
              <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">
                    Mobile apps
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                    LeadRelay in your pocket
                  </h2>
                  <p className="mt-4 max-w-lg text-base leading-relaxed text-brand-100">
                    The iOS and Android apps are in development. They will use
                    the same account and the same leads as the web app. Use the
                    web app today, and install the app when it lands.
                  </p>

                  <div className="mt-7 flex flex-wrap gap-3">
                    <StoreBadge platform="App Store" href={storeLinks.appStore} />
                    <StoreBadge platform="Google Play" href={storeLinks.googlePlay} />
                  </div>

                  <p className="mt-4 text-xs text-brand-200">
                    Store links appear here when the listings are published.
                  </p>
                </div>

                <div className="justify-self-center">
                  <div className="w-[240px] rounded-[2rem] border border-white/15 bg-white/5 p-2.5">
                    <div className="rounded-[1.6rem] bg-white p-4 text-ink">
                      <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-line" />
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-700">
                        Today
                      </p>
                      <h3 className="mt-1 text-base font-bold">3 follow-ups</h3>
                      <div className="mt-3 space-y-2">
                        {["Dean Whitlock", "Marta Ellis", "Ravi Shah"].map((n) => (
                          <div
                            key={n}
                            className="flex items-center gap-2 rounded-lg border border-line px-2 py-1.5"
                          >
                            <span className="h-5 w-5 rounded-full bg-brand-100" />
                            <span className="text-[11px] font-medium">{n}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 grid grid-cols-4 gap-1.5">
                        {[0, 1, 2, 3].map((i) => (
                          <span
                            key={i}
                            className={`h-1.5 rounded-full ${
                              i === 0 ? "bg-brand-600" : "bg-brand-50"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-center text-[11px] text-brand-200">
                    App preview
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-line bg-wash py-16 sm:py-20">
          <div className="container-page text-center">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Stop losing leads you already paid for
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-soft">
              Create an account, add your open leads, and see the follow-ups
              that were waiting for you.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/create-account" className="btn-primary !px-6 !py-3.5">
                Create your account
              </Link>
              <Link href="/sign-in" className="btn-secondary !px-6 !py-3.5">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
