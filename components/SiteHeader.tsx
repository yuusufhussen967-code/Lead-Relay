import Link from "next/link";
import { Logo } from "./Logo";
import { nav } from "@/lib/site";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-white/85 backdrop-blur">
      <div className="container-page flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
        <Logo />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink-soft transition-colors hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <Link
            href="/sign-in"
            className="rounded-full px-3 py-2 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
          >
            Sign in
          </Link>
          <Link href="/create-account" className="btn-primary !px-4 !py-2.5">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}
