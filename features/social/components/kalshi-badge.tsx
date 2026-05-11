import { cn } from '@/lib/utils';

interface KalshiBadgeProps {
  displayName: string;
  description?: string;
  badgePath?: string;
  colorHex?: string;
  userRank?: number;
  className?: string;
}

export function KalshiBadge({
  displayName,
  description,
  badgePath,
  colorHex,
  userRank,
  className,
}: KalshiBadgeProps) {
  const accent = colorHex ?? '#D4FF2B';
  return (
    <div
      className={cn(
        'group inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-medium border transition-colors',
        className,
      )}
      style={{
        borderColor: accent + '55',
        backgroundColor: accent + '12',
      }}
      title={description ?? displayName}
    >
      {badgePath ? (
        <img src={badgePath} alt="" className="h-3.5 w-3.5 object-contain" />
      ) : (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: accent }}
          aria-hidden="true"
        />
      )}
      {userRank != null && (
        <span className="font-mono font-bold tabular-nums" style={{ color: accent }}>
          #{userRank}
        </span>
      )}
      <span className="text-foreground/85">{displayName}</span>
    </div>
  );
}
