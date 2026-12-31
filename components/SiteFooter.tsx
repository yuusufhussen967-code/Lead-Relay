import Link from "next/link";
import { Logo } from "./Logo";
import { nav, site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-wash">
      <div className="container-page py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-soft">
              Lead management and follow-up for home service businesses. Every
              lead, every follow-up, in one place.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">Product</h3>
            <ul className="mt-4 space-y-3 text-sm text-ink-soft">
              {nav.map((item) => (
                <li key={item.href}>
                  <a className="hover:text-ink" href={item.href}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">Account</h3>
            <ul className="mt-4 space-y-3 text-sm text-ink-soft">
              <li>
                <Link className="hover:text-ink" href="/sign-in">
                  Sign in
                </Link>
              </li>
              <li>
                <Link className="hover:text-ink" href="/create-account">
                  Create account
                </Link>
              </li>
              <li>
                <Link className="hover:text-ink" href="/forgot-password">
                  Reset password
                </Link>
              </li>
              <li>
                <Link className="hover:text-ink" href="/app">
                  Open web app
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">Company</h3>
            <ul className="mt-4 space-y-3 text-sm text-ink-soft">
              <li>
                <a className="hover:text-ink" href={`mailto:${site.supportEmail}`}>
                  {site.supportEmail}
                </a>
              </li>
              <li>
                <Link className="hover:text-ink" href="/privacy">
                  Privacy
                </Link>
              </li>
              <li>
                <Link className="hover:text-ink" href="/terms">
                  Terms
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-xs text-ink-mute sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.name}. All rights reserved.
          </p>
          <p>Built for home service teams.</p>
        </div>
      </div>
    </footer>
  );
}
