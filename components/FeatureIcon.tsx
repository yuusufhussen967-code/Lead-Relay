type IconProps = { name: string; className?: string };

const paths: Record<string, React.ReactNode> = {
  inbox: (
    <>
      <path d="M4 13.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5" />
      <path d="M4 13.5 7 6.5A2 2 0 0 1 8.8 5.2h6.4A2 2 0 0 1 17 6.5l3 7" />
      <path d="M4 13.5h4.5l1 2.5h5l1-2.5H20" />
    </>
  ),
  pipeline: (
    <>
      <rect x="3.5" y="4.5" width="4" height="14" rx="1.5" />
      <rect x="10" y="4.5" width="4" height="9" rx="1.5" />
      <rect x="16.5" y="4.5" width="4" height="5.5" rx="1.5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 1 0-12 0c0 4-1.5 5.5-2 6.5h16c-.5-1-2-2.5-2-6.5Z" />
      <path d="M10 18.5a2 2 0 0 0 4 0" />
    </>
  ),
  timeline: (
    <>
      <path d="M6 4.5v15" />
      <circle cx="6" cy="8" r="1.6" />
      <circle cx="6" cy="16" r="1.6" />
      <path d="M10.5 8h9M10.5 16h6" />
    </>
  ),
  team: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.5a3 3 0 0 1 0 5.8M17 19a5.5 5.5 0 0 0-1.6-3.9" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
};

export function FeatureIcon({ name, className = "" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name] ?? paths.inbox}
    </svg>
  );
}
