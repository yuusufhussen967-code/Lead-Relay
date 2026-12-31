'use client';

import { useEffect, useState } from 'react';

type WeglotInstance = {
  initialized?: boolean;
  switchTo: (language: string) => void;
  getCurrentLanguage?: () => string;
  on: (event: string, handler: (payload?: unknown) => void) => void;
};

declare global {
  interface Window {
    Weglot?: WeglotInstance;
  }
}

const PUBLIC_ID = process.env.NEXT_PUBLIC_WEGLOT_PUBLIC_ID?.trim() ?? '';
const SOURCE_LOCALE = 'en';
const TARGET_LOCALE = 'es';

const LANGUAGES = [
  { code: SOURCE_LOCALE, label: 'English' },
  { code: TARGET_LOCALE, label: 'Español' },
] as const;

/**
 * Language switcher for the Weglot browser script.
 * Stays hidden until Weglot is loaded and initialized.
 */
export function LanguageSwitcher() {
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState<string>(SOURCE_LOCALE);

  useEffect(() => {
    if (!PUBLIC_ID) return;

    let active = true;
    let bound = false;

    const bind = () => {
      const weglot = window.Weglot;
      if (!active || !weglot || bound) return;
      bound = true;

      const sync = (payload?: unknown) => {
        const code =
          typeof payload === 'string'
            ? payload
            : weglot.getCurrentLanguage?.() ?? SOURCE_LOCALE;
        setCurrent(code === TARGET_LOCALE ? TARGET_LOCALE : SOURCE_LOCALE);
      };

      weglot.on('languageChanged', (payload) => sync(payload));
      sync();
      setReady(true);
    };

    const attach = (): boolean => {
      const weglot = window.Weglot;
      if (!weglot) return false;
      if (weglot.initialized) {
        bind();
      } else {
        weglot.on('initialized', () => bind());
      }
      return true;
    };

    if (attach()) {
      return () => {
        active = false;
      };
    }

    const timer = window.setInterval(() => {
      if (attach()) window.clearInterval(timer);
    }, 200);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  if (!ready) return null;

  return (
    <div
      className="flex items-center rounded-full border border-line bg-white p-0.5"
      role="group"
      aria-label="Language"
    >
      {LANGUAGES.map((language) => {
        const selected = language.code;
        const active = current === selected;
        return (
          <button
            key={selected}
            type="button"
            lang={selected}
            aria-label={language.label}
            aria-pressed={active}
            onClick={() => {
              const Weglot = window.Weglot;
              if (Weglot) Weglot.switchTo(selected);
            }}
            className={`rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? 'bg-brand-600 text-white'
                : 'text-ink-soft hover:text-ink'
            }`}
          >
            {selected.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
