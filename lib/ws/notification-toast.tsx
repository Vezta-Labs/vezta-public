"use client"

import { useEffect, useRef } from "react"
import { useAtomValue } from "jotai"
import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { toast } from "@/lib/toast"
import { notificationsAtom } from "@/lib/ws/atoms"

export function NotificationToastListener() {
  const notifications = useAtomValue(notificationsAtom)
  const prevCountRef = useRef(0)
  const queryClient = useQueryClient()
  const router = useRouter()

  useEffect(() => {
    if (notifications.length > prevCountRef.current && prevCountRef.current > 0) {
      const newest = notifications[0]
      if (newest) {
        if (newest.type === "mission_completed") {
          toast.success(newest.title, {
            description: newest.message,
            duration: 6000,
            soundCategory: "notification",
            action: {
              label: "Claim",
              onClick: () => router.push("/rewards?tab=missions"),
            },
          })
          queryClient.invalidateQueries({ queryKey: [{ url: "/api/v1/rewards" }] })
        } else {
          toast(newest.title, {
            description: newest.message,
            duration: 5000,
            soundCategory: "news",
          })
        }
      }
    }
    prevCountRef.current = notifications.length
  }, [notifications, queryClient, router])

  return null
}
