'use client';

import { useEffect } from 'react';

const PUBLIC_ID = process.env.NEXT_PUBLIC_WEGLOT_PUBLIC_ID?.trim() ?? '';
const SCRIPT_ID = 'weglot-script';

/**
 * Loads the Weglot translation script for the public site.
 * Without NEXT_PUBLIC_WEGLOT_PUBLIC_ID no request is sent.
 */
export function WeglotScript() {
  useEffect(() => {
    if (!PUBLIC_ID) return;
    if (document.getElementById(SCRIPT_ID)) return;

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = `https://cdn.weglot.com/weglot.min.js?init=${encodeURIComponent(PUBLIC_ID)}`;
    script.async = true;
    document.head.appendChild(script);
  }, []);

  return null;
}
