"use client"

import type { Venue } from "@/lib/lifi/constants"

interface WithdrawModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultVenue?: Venue
}

export function WithdrawModal(_props: WithdrawModalProps) {
  // [proprietary]
  return null
}
