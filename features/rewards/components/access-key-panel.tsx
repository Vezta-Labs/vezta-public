"use client"

import { Button } from "@/components/ui/button"
import { Key, Plus, Loader2 } from "lucide-react"
import { toast } from "@/lib/toast"
import { useGetMyKeys } from "@/lib/api/gen/hooks/rewardsController/useGetMyKeys"
import { useGenerateAccessKey } from "@/lib/api/gen/hooks/rewardsController/useGenerateAccessKey"
import { useQueryClient } from "@tanstack/react-query"
import { getMyKeysQueryKey } from "@/lib/api/gen/hooks/rewardsController/useGetMyKeys"
import { getRewardsQueryKey } from "@/lib/api/gen/hooks/rewardsController/useGetRewards"

interface AccessKeyPanelProps {
  keyCount: number
  earnProgress: { currentVolume: number; nextKeyAt: number }
  weeklyCap: { earned: number; max: number }
}

export function AccessKeyPanel({ keyCount, earnProgress, weeklyCap }: AccessKeyPanelProps) {
  const queryClient = useQueryClient()
  const { data: myKeys } = useGetMyKeys()
  const { mutate: generateKey, isPending: generating } = useGenerateAccessKey({
    mutation: {
      onSuccess: () => {
        toast.success("Access key generated!")
        queryClient.invalidateQueries({ queryKey: getMyKeysQueryKey() })
        queryClient.invalidateQueries({ queryKey: getRewardsQueryKey() })
      },
      onError: () => {
        toast.error("Failed to generate key")
      },
    },
  })

  const activeKeys = myKeys?.totalActive ?? keyCount
  const cap = myKeys?.weeklyCap ?? weeklyCap
  const eligible = myKeys?.eligibility?.eligible ?? false

  const progressPct = Math.min((earnProgress.currentVolume / earnProgress.nextKeyAt) * 100, 100)
  const canGenerate = eligible || (cap.earned < cap.max && progressPct >= 100)

  return (
    <div className="p-6 bg-card border border-border rounded-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-widest">Access Keys</h3>
        <div className="flex items-center gap-1.5 text-primary">
          <Key className="h-4 w-4" />
          <span className="text-lg font-bold font-mono">{activeKeys}</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Earn progress</span>
          <span className="font-mono">${earnProgress.currentVolume} / ${earnProgress.nextKeyAt}</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Weekly cap</span>
        <span className="font-mono">{cap.earned} / {cap.max}</span>
      </div>

      <Button
        size="sm"
        className="w-full gap-1.5"
        disabled={!canGenerate || generating}
        onClick={() => generateKey()}
      >
        {generating ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Plus className="h-3.5 w-3.5" />
            Generate Key
          </>
        )}
      </Button>

      {myKeys?.eligibility && !myKeys.eligibility.eligible && myKeys.eligibility.reason && (
        <p className="text-[10px] text-muted-foreground text-center">
          {myKeys.eligibility.reason}
        </p>
      )}
    </div>
  )
}
