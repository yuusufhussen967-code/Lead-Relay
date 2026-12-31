import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 bg-white">
        <div className="container-page max-w-3xl py-16 sm:py-20">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Terms of service
          </h1>
          <p className="mt-3 text-sm text-ink-mute">Draft — pending legal review.</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-soft">
            <section>
              <h2 className="text-base font-semibold text-ink">The service</h2>
              <p className="mt-2">
                LeadRelay is a lead management and follow-up tool for home service
                businesses. It is not a replacement for your own business records.
              </p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink">Your account</h2>
              <p className="mt-2">
                You are responsible for the users you invite and for the accuracy
                of the data your team enters. Keep your login details private.
              </p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink">Billing</h2>
              <p className="mt-2">
                Paid plans renew monthly. You can cancel at any time. Billing is
                not live yet, and no charges are made at this stage.
              </p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink">Contact</h2>
              <p className="mt-2">Questions about these terms: {site.supportEmail}.</p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
