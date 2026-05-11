import { cn } from "@/lib/utils";

export type ConnectionStatus = "connected" | "reconnecting" | "disconnected";

interface ConnectionDotProps {
  status: ConnectionStatus;
}

export function ConnectionDot({ status }: ConnectionDotProps) {
  return (
    <div className="flex items-center gap-1.5">
      <div
        className={cn(
          "h-2 w-2 rounded-full",
          status === "connected" &&
            "bg-success animate-[pulse-dot_2s_ease-in-out_infinite]",
          status === "reconnecting" &&
            "bg-yellow-500 animate-[pulse-dot_1s_ease-in-out_infinite]",
          status === "disconnected" && "bg-destructive"
        )}
      />
      <span className="text-xs text-muted-foreground" aria-live="polite">
        {status === "connected"
          ? "LIVE"
          : status === "reconnecting"
            ? "RECONNECTING..."
            : "OFFLINE"}
      </span>
    </div>
  );
}
