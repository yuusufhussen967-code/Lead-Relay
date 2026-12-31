import { initialsOf, AVATAR_COLORS } from '@/lib/app-types';

export function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const color = AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
  return (
    <span
      className={`rounded-full flex items-center justify-center font-semibold text-white shrink-0 ${
        small ? 'w-8 h-8 text-[11px]' : 'w-10 h-10 text-[13px]'
      }`}
      style={{ background: color }}
    >
      {initialsOf(name)}
    </span>
  );
}