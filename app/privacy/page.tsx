import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 bg-white">
        <div className="container-page max-w-3xl py-16 sm:py-20">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Privacy policy
          </h1>
          <p className="mt-3 text-sm text-ink-mute">Draft — pending legal review.</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-soft">
            <section>
              <h2 className="text-base font-semibold text-ink">What we collect</h2>
              <p className="mt-2">
                Account details (business name, your name, email address) and the
                lead and customer records your team enters into LeadRelay.
              </p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink">How we use it</h2>
              <p className="mt-2">
                To run your account, show your data to your team, and send the
                emails you need for sign-in and password recovery.
              </p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink">Who can see it</h2>
              <p className="mt-2">
                Only users in your business account. Records are separated per
                business, so no other customer can see your leads.
              </p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink">Your choices</h2>
              <p className="mt-2">
                You can request an export or deletion of your data at any time by
                writing to {site.supportEmail}.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
