export function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
      <span className="h-1.5 w-1.5 rounded-full bg-destructive animate-[pulse-dot_1.5s_ease-in-out_infinite]" />
      LIVE
    </span>
  );
}
