"use client"

import { useState } from "react"
import { useIsDesktop } from "@/hooks/use-media-query"
import { cn } from "@/lib/utils"
import {
  SettingsSidebar,
  type SettingsSection,
} from "@/features/settings/components/settings-sidebar"
import { SettingsProfile } from "@/features/settings/components/settings-profile"
import { SettingsWallet } from "@/features/settings/components/settings-wallet"
import { SettingsTrading } from "@/features/settings/components/settings-trading"
import { SettingsNotifications } from "@/features/settings/components/settings-notifications"
import { SettingsDisplay } from "@/features/settings/components/settings-display"
import { SettingsLock } from "@/features/settings/components/settings-lock"
import { SettingsApi } from "@/features/settings/components/settings-api"
import { EmailVerificationModal } from "@/features/overlays/components/email-verification"
import { CryptoDepositModal } from "@/features/overlays/components/crypto-deposit"
import { FiatOnrampModal } from "@/features/overlays/components/fiat-onramp"

export default function SettingsPage() {
  const [activeSection, setActiveSection] =
    useState<SettingsSection>("profile")
  const [emailVerifyOpen, setEmailVerifyOpen] = useState(false)
  const [cryptoDepositOpen, setCryptoDepositOpen] = useState(false)
  const [fiatOnrampOpen, setFiatOnrampOpen] = useState(false)
  const isDesktop = useIsDesktop()

  return (
    <div className="flex flex-col lg:flex-row h-full w-full">
      {isDesktop ? (
        <SettingsSidebar active={activeSection} onChange={setActiveSection} />
      ) : (
        <div className="flex overflow-x-auto scrollbar-none border-b border-border shrink-0 bg-card">
          {(["profile", "wallet", "trading", "notifications", "display", "api"] as const).map((section) => (
            <button
              key={section}
              onClick={() => setActiveSection(section)}
              className={cn(
                "px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors relative capitalize",
                activeSection === section
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {section === "api" ? "API" : section.charAt(0).toUpperCase() + section.slice(1)}
              {activeSection === section && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
              )}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-12 py-4 sm:py-6 lg:py-8 flex flex-col items-center">
        <div className="w-full max-w-4xl">
          {activeSection === "profile" && (
            <SettingsProfile onVerifyEmailClick={() => setEmailVerifyOpen(true)} />
          )}
          {activeSection === "wallet" && (
            <SettingsWallet
              onConnectClick={() => {}}
              onDepositClick={() => setCryptoDepositOpen(true)}
            />
          )}
          {activeSection === "trading" && (
            <SettingsLock>
              <SettingsTrading />
            </SettingsLock>
          )}
          {activeSection === "notifications" && (
            <SettingsLock>
              <SettingsNotifications />
            </SettingsLock>
          )}
          {activeSection === "display" && (
            <SettingsLock>
              <SettingsDisplay />
            </SettingsLock>
          )}
          {activeSection === "api" && (
            <SettingsLock>
              <SettingsApi />
            </SettingsLock>
          )}
        </div>
      </div>

      <EmailVerificationModal open={emailVerifyOpen} onOpenChange={setEmailVerifyOpen} />
      <CryptoDepositModal open={cryptoDepositOpen} onOpenChange={setCryptoDepositOpen} />
      <FiatOnrampModal open={fiatOnrampOpen} onOpenChange={setFiatOnrampOpen} />
    </div>
  )
}
