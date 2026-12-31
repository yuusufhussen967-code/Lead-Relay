import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5"
      aria-label="LeadRelay home"
    >
      <span className="brandmark">L</span>
      <span
        className={`text-[1.0625rem] font-bold tracking-tight ${
          light ? "text-white" : "text-ink"
        }`}
      >
        LeadRelay
      </span>
    </Link>
  );
}
