"use client"

import { useEffect } from "react"
import { expandMiniApp } from "@/lib/telegram-webapp"

export default function TgLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    expandMiniApp()
  }, [])

  return <>{children}</>
}