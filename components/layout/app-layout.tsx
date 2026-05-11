"use client"

import { Navbar } from "./navbar"
import { BottomStatusBar } from "./bottom-status-bar"
import { MobileNav } from "./mobile-nav"
import { GlobalSidebar } from "./global-sidebar"
import { useRouter } from "next/navigation"
import { useAuth } from "@/providers/auth-provider"
import { VeztaCascadeLoader } from "./vezta-cascade-loader"

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, hasBetaAccess } = useAuth()
  const router = useRouter()

  // During hydration or while loading auth state, show a clean skeleton.
  if (isLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-background text-primary">
        <VeztaCascadeLoader size={88} />
      </div>
    )
  }

  // Client-side safety net: middleware handles the server-side redirect,
  // but if middleware isn't registered or the session expires during a
  // client-side navigation, redirect instead of showing a blank screen.
  if (!isLoading) {
    if (!isAuthenticated && typeof window !== "undefined") {
      const path = window.location.pathname + window.location.search
      router.replace(`/login?redirect=${encodeURIComponent(path)}`)
      return null
    }
    if (!hasBetaAccess && typeof window !== "undefined") {
      const path = window.location.pathname + window.location.search
      router.replace(`/access-key?redirect=${encodeURIComponent(path)}`)
      return null
    }
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-background">
      <Navbar />
      <GlobalSidebar>
        <main className="flex-1 overflow-auto pb-14 lg:pb-0">{children}</main>
      </GlobalSidebar>
      <BottomStatusBar />
      <MobileNav />
    </div>
  )
}
