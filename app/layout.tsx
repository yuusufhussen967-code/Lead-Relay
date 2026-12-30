import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import tokens from '../design-tokens.json';
import './style.css';

export const metadata: Metadata = { title: 'LeadRelay - Lead workspace', description: 'Keep every home service opportunity moving.' };

const theme = {
  '--navy': tokens.colors.navy,
  '--blue': tokens.colors.blue,
  '--violet': tokens.colors.violet,
  '--bg': tokens.colors.background,
  '--card': tokens.colors.card,
  '--muted': tokens.colors.muted,
  '--line': tokens.colors.line,
  '--green': tokens.colors.success,
  '--warning': tokens.colors.warning,
  '--danger': tokens.colors.danger,
  '--space-sm': `${tokens.spacing.sm}px`,
  '--space-md': `${tokens.spacing.md}px`,
  '--space-lg': `${tokens.spacing.lg}px`,
  '--space-xl': `${tokens.spacing.xl}px`,
  '--radius-md': `${tokens.radii.md}px`,
  '--radius-lg': `${tokens.radii.lg}px`,
  '--radius-xl': `${tokens.radii.xl}px`,
  '--radius-pill': `${tokens.radii.pill}px`,
  '--shadow-card': `0 8px ${tokens.shadow.radius}px ${tokens.shadow.color}14`,
} as CSSProperties & { [key: `--${string}`]: string };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body style={theme}>{children}</body></html>;
}
