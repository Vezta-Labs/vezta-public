"use client"

import { useEffect } from "react"
import { Toaster } from "sonner"
import { useGetPreferences } from "@/lib/api/gen/hooks/userController"
import { syncNotificationPreferences } from "@/lib/toast"
import { useAuth } from "@/providers/auth-provider"

type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"

export function DynamicToaster() {
  const { isAuthenticated } = useAuth()
  const { data: prefs } = useGetPreferences({ query: { enabled: isAuthenticated } })

  const ap = prefs?.alertPreferences
  const position = (ap?.toastPosition as ToastPosition) || "bottom-right"

  // Sync preferences to the module-level toast wrapper
  useEffect(() => {
    if (ap) {
      syncNotificationPreferences({
        displayNotifications: ap.displayNotifications,
        notificationSound: ap.notificationSound,
        walletTrackingSound: ap.walletTrackingSound,
        newsNotificationSound: ap.newsNotificationSound,
        notificationVolume: ap.notificationVolume,
      })
    }
  }, [ap])

  return (
    <Toaster
      theme="dark"
      position={position}
      toastOptions={{
        className: "w-[340px] rounded-lg border-border bg-card text-foreground",
        style: {
          padding: "12px 16px",
        },
      }}
    />
  )
}
