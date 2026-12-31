import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ReactNode } from "react";

/**
 * Card-only shell for the account pages.
 * The root chrome does not add header or footer to account pages.
 * The form fields are enabled and wired to the real Supabase auth.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="flex-1 container-page flex justify-center py-14 sm:py-20">
        <div className="w-full max-w-md">
          <div className="card p-6 sm:p-8">
            <div className="mb-6 flex justify-center sm:hidden">
              <Logo />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {subtitle}
            </p>

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-3.5">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                i
              </span>
              <p className="text-[13px] leading-relaxed text-brand-900">
                Sign in connects to the LeadRelay backend. Your account, leads
                and follow-ups live in one secure workspace.
              </p>
            </div>

            {children}

            <div className="mt-6 border-t border-line pt-5 text-sm text-ink-soft">
              {footer}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-ink-mute">
            <Link href="/" className="hover:text-ink">
              ← Back to leadrelay.app
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function Field({
  label,
  name,
  type,
  value,
  placeholder,
  autoComplete,
  disabled,
  onChange,
}: {
  label: string;
  name?: string;
  type: string;
  value?: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled ?? false}
        onChange={onChange ?? undefined}
      />
    </div>
  );
}
