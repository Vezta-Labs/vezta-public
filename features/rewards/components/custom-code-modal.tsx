"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Check, X, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { useCheckCodeAvailability } from "@/lib/api/gen/hooks/rewardsController/useCheckCodeAvailability"
import { useSetCustomReferralCode } from "@/lib/api/gen/hooks/rewardsController/useSetCustomReferralCode"
import { getRewardsQueryKey } from "@/lib/api/gen/hooks/rewardsController/useGetRewards"
import { getReferralsQueryKey } from "@/lib/api/gen/hooks/rewardsController/useGetReferrals"
import { useQueryClient } from "@tanstack/react-query"

interface CustomCodeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentCode: string | null
  onUpdated?: () => void
}

export function CustomCodeModal({ open, onOpenChange, currentCode, onUpdated }: CustomCodeModalProps) {
  const queryClient = useQueryClient()
  const [code, setCode] = useState(currentCode ?? "")
  const [debouncedCode, setDebouncedCode] = useState("")

  const isValidFormat = /^[A-Za-z0-9]{4,12}$/.test(code)

  // Debounce the code for availability check
  useEffect(() => {
    if (!isValidFormat) {
      setDebouncedCode("")
      return
    }
    const timer = setTimeout(() => setDebouncedCode(code), 500)
    return () => clearTimeout(timer)
  }, [code, isValidFormat])

  const { data: availabilityResult, isFetching: checking } = useCheckCodeAvailability(
    { code: debouncedCode },
    { query: { enabled: debouncedCode.length >= 4 } }
  )

  const available = debouncedCode && availabilityResult ? availabilityResult.available : null

  const { mutate: setCustomCode, isPending: submitting } = useSetCustomReferralCode({
    mutation: {
      onSuccess: (result) => {
        toast.success(`Custom code set: ${result.code}`)
        queryClient.invalidateQueries({ queryKey: getRewardsQueryKey() })
        queryClient.invalidateQueries({ queryKey: getReferralsQueryKey() })
        onUpdated?.()
        onOpenChange(false)
      },
      onError: () => {
        toast.error("Failed to set custom code")
      },
    },
  })

  const handleChange = (value: string) => {
    const filtered = value.replace(/[^A-Za-z0-9]/g, "").slice(0, 12)
    setCode(filtered)
  }

  const handleSubmit = () => {
    if (!isValidFormat || available === false) return
    setCustomCode({ data: { code } })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set Custom Referral Code</DialogTitle>
          <DialogDescription>
            Choose a unique code (4-12 alphanumeric characters) for your referral link.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Input
              value={code}
              onChange={(e) => handleChange(e.target.value)}
              placeholder="e.g. mycode"
              className="pr-10 font-mono"
              maxLength={12}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {checking && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              {!checking && available === true && isValidFormat && (
                <Check className="h-4 w-4 text-success" />
              )}
              {!checking && available === false && (
                <X className="h-4 w-4 text-destructive" />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className={cn(
              "text-xs",
              code.length > 0 && !isValidFormat ? "text-destructive" : "text-muted-foreground"
            )}>
              {code.length > 0 && code.length < 4
                ? `${4 - code.length} more characters needed`
                : "4-12 alphanumeric characters"}
            </p>
            <span className="text-xs text-muted-foreground font-mono">{code.length}/12</span>
          </div>

          {available === false && (
            <p className="text-xs text-destructive">This code is already taken.</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!isValidFormat || available === false || submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Setting...
              </>
            ) : (
              "Set Code"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
