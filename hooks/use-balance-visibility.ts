"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

interface BalanceVisibilityState {
  visible: boolean
  toggle: () => void
}

export const useBalanceVisibility = create<BalanceVisibilityState>()(
  persist(
    (set) => ({
      visible: true,
      toggle: () => set((s) => ({ visible: !s.visible })),
    }),
    { name: "vezta-balance-visibility" }
  )
)

export const HIDDEN_VALUE = "\u2022\u2022\u2022\u2022"
