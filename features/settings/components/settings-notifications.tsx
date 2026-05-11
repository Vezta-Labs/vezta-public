"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { CheckCircle2, ChevronDown } from "lucide-react"
import { useUpdatePreferences } from "@/lib/api/gen/hooks/userController/useUpdatePreferences"
import { useGetPreferences } from "@/lib/api/gen/hooks/userController/useGetPreferences"
import { useGetProfile } from "@/lib/api/gen/hooks/userController/useGetProfile"
import { useSendEmailVerification } from "@/lib/api/gen/hooks/userController/useSendEmailVerification"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

const soundOptions = [
  { value: "chime", label: "Chime (Default)" },
  { value: "ding", label: "Ding" },
  { value: "bell", label: "Bell" },
  { value: "none", label: "None" },
]

const quietHoursOptions = [
  { value: "off", label: "Off" },
  { value: "22:00-07:00", label: "10:00 PM - 7:00 AM" },
  { value: "23:00-08:00", label: "11:00 PM - 8:00 AM" },
  { value: "00:00-09:00", label: "12:00 AM - 9:00 AM" },
]

export function SettingsNotifications() {
  const { data: profile } = useGetProfile()
  const { data: prefs } = useGetPreferences()

  const [email, setEmail] = useState("")

  // Email notification toggles
  const [priceAlerts, setPriceAlerts] = useState(true)
  const [tradeConfirmations, setTradeConfirmations] = useState(true)
  const [socialNotifications, setSocialNotifications] = useState(true)
  const [marketResolved, setMarketResolved] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(true)

  // In-app notification toggles
  const [inAppTrade, setInAppTrade] = useState(true)
  const [inAppCopy, setInAppCopy] = useState(true)
  const [inAppWatchlist, setInAppWatchlist] = useState(false)
  const [inAppPnl, setInAppPnl] = useState(true)

  // Alert preferences
  const [notificationSound, setNotificationSound] = useState("chime")
  const [quietHours, setQuietHours] = useState("off")
  const [doNotDisturb, setDoNotDisturb] = useState(false)
  const [soundOpen, setSoundOpen] = useState(false)
  const [quietOpen, setQuietOpen] = useState(false)

  useEffect(() => {
    if (profile?.email) setEmail(profile.email)
  }, [profile])

  useEffect(() => {
    if (prefs?.notificationChannels) {
      const ch = prefs.notificationChannels as Record<string, boolean>
      if (ch.priceAlerts != null) setPriceAlerts(ch.priceAlerts)
      if (ch.tradeConfirmations != null) setTradeConfirmations(ch.tradeConfirmations)
      if (ch.socialNotifications != null) setSocialNotifications(ch.socialNotifications)
      if (ch.marketResolved != null) setMarketResolved(ch.marketResolved)
      if (ch.weeklyDigest != null) setWeeklyDigest(ch.weeklyDigest)
    }
    if (prefs?.inAppNotifications) {
      const ia = prefs.inAppNotifications as Record<string, boolean>
      if (ia.tradeConfirmations != null) setInAppTrade(ia.tradeConfirmations)
      if (ia.copyTradeAlerts != null) setInAppCopy(ia.copyTradeAlerts)
      if (ia.watchlistUpdates != null) setInAppWatchlist(ia.watchlistUpdates)
      if (ia.pnlMilestones != null) setInAppPnl(ia.pnlMilestones)
    }
    if (prefs?.alertPreferences) {
      const ap = prefs.alertPreferences as Record<string, string | boolean>
      if (ap.notificationSound) setNotificationSound(ap.notificationSound as string)
      if (ap.quietHours) setQuietHours(ap.quietHours as string)
      if (ap.doNotDisturb != null) setDoNotDisturb(ap.doNotDisturb as boolean)
    }
  }, [prefs])

  const { mutate: updatePrefs, isPending } = useUpdatePreferences({
    mutation: {
      onSuccess: () => toast.success("Notification preferences saved"),
      onError: () => toast.error("Failed to save preferences"),
    },
  })

  const { mutate: sendVerification, isPending: isSendingVerification } = useSendEmailVerification({
    mutation: {
      onSuccess: () => toast.success("Verification email sent"),
      onError: () => toast.error("Failed to send verification email"),
    },
  })

  const handleSave = () => {
    updatePrefs({
      data: {
        notificationChannels: {
          priceAlerts,
          tradeConfirmations,
          socialNotifications,
          marketResolved,
          weeklyDigest,
        },
        inAppNotifications: {
          tradeConfirmations: inAppTrade,
          copyTradeAlerts: inAppCopy,
          watchlistUpdates: inAppWatchlist,
          pnlMilestones: inAppPnl,
        },
        alertPreferences: {
          notificationSound,
          quietHours,
          doNotDisturb,
        },
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between w-full">
        <h2 className="text-2xl font-bold text-foreground">Notifications</h2>
        <Button
          className="bg-primary text-primary-foreground font-semibold px-6 hover:bg-primary/90"
          onClick={handleSave}
          disabled={isPending}
        >
          {isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="flex flex-col gap-4 p-7 bg-card border border-border rounded-lg">
        <div className="flex flex-col">
          <h3 className="text-[15px] font-semibold text-foreground">Email Address</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Required for email notifications. Your email is never shared publicly.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-secondary border-border h-10 px-3.5 flex-1"
          />
          <Button
            variant="secondary"
            className="shrink-0 h-10 border border-border px-5"
            onClick={() => sendVerification({ data: { email } as never })}
            disabled={isSendingVerification}
          >
            {isSendingVerification ? "Sending..." : "Change"}
          </Button>
        </div>

        {profile?.emailVerified && (
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
            <span className="text-xs font-medium text-success">Email verified</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5 p-7 bg-card border border-border rounded-lg">
        <div className="flex flex-col gap-1">
          <h3 className="text-[15px] font-semibold text-foreground">Email Notifications</h3>
          <p className="text-xs text-muted-foreground">
            Choose which events trigger email notifications to your verified email address.
          </p>
        </div>

        <div className="h-[1px] w-full bg-border" />

        <div className="flex flex-col gap-5">
          {[
            { id: "price_alerts", title: "Price Alerts", desc: "When a market hits your custom target price", checked: priceAlerts, onChange: setPriceAlerts },
            { id: "trade_confirms", title: "Trade Confirmations", desc: "When your orders are filled or cancelled", checked: tradeConfirmations, onChange: setTradeConfirmations },
            { id: "social", title: "Social Notifications", desc: "When someone replies to your comment on a market", checked: socialNotifications, onChange: setSocialNotifications },
            { id: "market_resolved", title: "Market Resolved", desc: "When markets you hold positions in have been resolved", checked: marketResolved, onChange: setMarketResolved },
            { id: "weekly_digest", title: "Weekly Digest", desc: "Summary of your portfolio performance and trending markets", checked: weeklyDigest, onChange: setWeeklyDigest },
          ].map((item) => (
            <div key={item.id} className="flex items-center justify-between w-full">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-foreground">{item.title}</span>
                <span className="text-xs text-muted-foreground">{item.desc}</span>
              </div>
              <Switch checked={item.checked} onCheckedChange={item.onChange} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-5 p-7 bg-card border border-border rounded-lg">
        <div className="flex flex-col gap-1">
          <h3 className="text-[15px] font-semibold text-foreground">In-App Notifications</h3>
          <p className="text-xs text-muted-foreground">
            Toast notifications and alerts shown within the terminal.
          </p>
        </div>

        <div className="h-[1px] w-full bg-border" />

        <div className="flex flex-col gap-5">
          {[
            { id: "trade_confirm", title: "Trade Confirmations", desc: "Show a toast when your order is filled", checked: inAppTrade, onChange: setInAppTrade },
            { id: "copy_alerts", title: "Copy Trade Alerts", desc: "Notify when a trader you copy makes a move", checked: inAppCopy, onChange: setInAppCopy },
            { id: "watchlist", title: "Watchlist Updates", desc: "Alerts for high volatility in your watchlisted markets", checked: inAppWatchlist, onChange: setInAppWatchlist },
            { id: "pnl_milestones", title: "Position PnL Milestones", desc: "Celebrate when a position hits +50%, +100%, etc.", checked: inAppPnl, onChange: setInAppPnl },
          ].map((item) => (
            <div key={item.id} className="flex items-center justify-between w-full">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-foreground">{item.title}</span>
                <span className="text-xs text-muted-foreground">{item.desc}</span>
              </div>
              <Switch checked={item.checked} onCheckedChange={item.onChange} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-5 p-7 bg-card border border-border rounded-lg">
        <h3 className="text-[15px] font-semibold text-foreground">Alert Preferences</h3>

        <div className="h-[1px] w-full bg-border" />

        <div className="grid grid-cols-2 gap-6 w-full">
          <div className="flex flex-col gap-2 w-full relative">
            <span className="text-[13px] font-semibold text-foreground">Notification Sound</span>
            <button
              onClick={() => { setSoundOpen(!soundOpen); setQuietOpen(false) }}
              className="flex items-center justify-between bg-secondary border border-border rounded-md px-3.5 h-10 w-full cursor-pointer hover:bg-secondary/80"
            >
              <span className="text-[13px] font-medium">
                {soundOptions.find((o) => o.value === notificationSound)?.label ?? "Chime (Default)"}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            {soundOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-10">
                {soundOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { setNotificationSound(opt.value); setSoundOpen(false) }}
                    className={cn(
                      "w-full text-left px-3.5 py-2.5 text-[13px] font-medium hover:bg-secondary/80 transition-colors first:rounded-t-md last:rounded-b-md",
                      notificationSound === opt.value ? "text-primary" : "text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 w-full relative">
            <span className="text-[13px] font-semibold text-foreground">Quiet Hours</span>
            <button
              onClick={() => { setQuietOpen(!quietOpen); setSoundOpen(false) }}
              className="flex items-center justify-between bg-secondary border border-border rounded-md px-3.5 h-10 w-full cursor-pointer hover:bg-secondary/80"
            >
              <span className="text-[13px] font-medium">
                {quietHoursOptions.find((o) => o.value === quietHours)?.label ?? "Off"}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            {quietOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-10">
                {quietHoursOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { setQuietHours(opt.value); setQuietOpen(false) }}
                    className={cn(
                      "w-full text-left px-3.5 py-2.5 text-[13px] font-medium hover:bg-secondary/80 transition-colors first:rounded-t-md last:rounded-b-md",
                      quietHours === opt.value ? "text-primary" : "text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="h-[1px] w-full bg-border" />

        <div className="flex items-center justify-between w-full">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-foreground">Do Not Disturb</span>
            <span className="text-xs text-muted-foreground">Mute all in-app notifications temporarily</span>
          </div>
          <Switch checked={doNotDisturb} onCheckedChange={setDoNotDisturb} />
        </div>
      </div>
    </div>
  )
}
