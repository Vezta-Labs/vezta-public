"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useGetPreferences, getPreferencesQueryKey } from "@/lib/api/gen/hooks/userController"
import { useUpdatePreferences } from "@/lib/api/gen/hooks/userController"
import { useQueryClient } from "@tanstack/react-query"
import { toast, syncNotificationPreferences } from "@/lib/toast"
import { playNotificationSound } from "@/lib/sounds"

const TOAST_POSITIONS = [
  { value: "top-left", label: "Top Left" },
  { value: "top-center", label: "Top Center" },
  { value: "top-right", label: "Top Right" },
  { value: "bottom-left", label: "Bottom Left" },
  { value: "bottom-center", label: "Bottom Center" },
  { value: "bottom-right", label: "Bottom Right" },
] as const

const SOUND_OPTIONS = [
  { value: "nudge", label: "Nudge" },
  { value: "chime", label: "Chime" },
  { value: "ding", label: "Ding" },
  { value: "bell", label: "Bell" },
  { value: "pop", label: "Pop" },
  { value: "none", label: "None" },
]

type ToastPosition = (typeof TOAST_POSITIONS)[number]["value"]

interface QuickSettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function QuickSettingsModal({ open, onOpenChange }: QuickSettingsModalProps) {
  const queryClient = useQueryClient()
  const { data: prefs } = useGetPreferences()
  const { mutate: updatePrefs, isPending } = useUpdatePreferences()

  const [displayNotifications, setDisplayNotifications] = useState(true)
  const [toastPosition, setToastPosition] = useState<ToastPosition>("bottom-right")
  const [notificationSoundEnabled, setNotificationSoundEnabled] = useState(true)
  const [notificationSound, setNotificationSound] = useState("chime")
  const [walletTrackingSound, setWalletTrackingSound] = useState("nudge")
  const [newsNotificationSound, setNewsNotificationSound] = useState("pop")
  const [notificationVolume, setNotificationVolume] = useState(70)
  const [orderBookFlashAnimations, setOrderBookFlashAnimations] = useState(true)
  const [tradesFlashAnimations, setTradesFlashAnimations] = useState(true)

  useEffect(() => {
    const ap = prefs?.alertPreferences
    if (ap) {
      if (ap.displayNotifications !== undefined) setDisplayNotifications(ap.displayNotifications)
      if (ap.toastPosition) setToastPosition(ap.toastPosition as ToastPosition)
      if (ap.notificationSound) {
        setNotificationSound(ap.notificationSound)
        setNotificationSoundEnabled(ap.notificationSound !== "none")
      }
      if (ap.walletTrackingSound) setWalletTrackingSound(ap.walletTrackingSound)
      if (ap.newsNotificationSound) setNewsNotificationSound(ap.newsNotificationSound)
      if (ap.notificationVolume !== undefined) setNotificationVolume(ap.notificationVolume)
      if (ap.orderBookFlashAnimations !== undefined) setOrderBookFlashAnimations(ap.orderBookFlashAnimations)
      if (ap.tradesFlashAnimations !== undefined) setTradesFlashAnimations(ap.tradesFlashAnimations)
    }
  }, [prefs])

  const handleSave = () => {
    updatePrefs(
      {
        data: {
          alertPreferences: {
            displayNotifications,
            toastPosition,
            notificationSound: notificationSoundEnabled ? notificationSound : "none",
            walletTrackingSound,
            newsNotificationSound,
            notificationVolume,
            orderBookFlashAnimations,
            tradesFlashAnimations,
          },
        },
      },
      {
        onSuccess: () => {
          // Immediately sync to module-level toast state so changes take effect now
          syncNotificationPreferences({
            displayNotifications,
            notificationSound: notificationSoundEnabled ? notificationSound : "none",
            walletTrackingSound,
            newsNotificationSound,
            notificationVolume,
          })
          // Invalidate so DynamicToaster picks up new position + other consumers re-render
          queryClient.invalidateQueries({ queryKey: getPreferencesQueryKey() })
          toast.raw.success("Settings saved")
          onOpenChange(false)
        },
        onError: () => {
          toast.raw.error("Failed to save settings")
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-[#0a0a0a] border-border p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle className="text-lg font-semibold text-foreground">
            Settings & Preferences
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Display Notification */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-foreground">Display Notification</span>
            <Switch
              checked={displayNotifications}
              onCheckedChange={setDisplayNotifications}
            />
          </div>

          {/* Toast Position */}
          <div className="space-y-3">
            <span className="text-sm text-foreground">Toast Position</span>
            <div className="grid grid-cols-3 gap-3">
              {TOAST_POSITIONS.map((pos) => {
                const isSelected = toastPosition === pos.value
                const isTop = pos.value.includes("top")
                const isLeft = pos.value.includes("left")
                const isCenter = pos.value.includes("center")
                const isRight = pos.value.includes("right")

                // Determine slide-in origin for hover animation
                const slideFrom = isLeft
                  ? "-translate-x-full"
                  : isRight
                    ? "translate-x-full"
                    : isTop
                      ? "-translate-y-full"
                      : "translate-y-full"

                return (
                  <div key={pos.value} className="flex flex-col items-center gap-1.5">
                    <button
                      onClick={() => {
                        setToastPosition(pos.value)
                        toast.raw("Notification preview", {
                          description: `Toast will appear here (${pos.label})`,
                          position: pos.value,
                          duration: 2000,
                        })
                      }}
                      className={cn(
                        "group relative w-full h-[72px] rounded-lg border overflow-hidden transition-colors",
                        isSelected
                          ? "border-primary/60 bg-[#1a1a1a]"
                          : "border-border bg-[#141414] hover:border-muted-foreground/40"
                      )}
                    >
                      {/* Static mini toast indicator */}
                      <div
                        className={cn(
                          "absolute flex items-center gap-1 transition-opacity duration-200 group-hover:opacity-0",
                          isTop ? "top-2.5" : "bottom-2.5",
                          isLeft && "left-2.5",
                          isCenter && "left-1/2 -translate-x-1/2",
                          isRight && "right-2.5"
                        )}
                      >
                        <div className={cn(
                          "w-[6px] h-[6px] rounded-full shrink-0",
                          isSelected ? "bg-primary" : "bg-primary/50"
                        )} />
                        <div className={cn(
                          "w-[36px] h-[6px] rounded-full",
                          isSelected ? "bg-primary" : "bg-primary/50"
                        )} />
                      </div>

                      {/* Hover: animated toast card that slides in */}
                      <div
                        className={cn(
                          "absolute flex items-start gap-1.5 p-1.5 rounded bg-[#222] border border-primary/30 shadow-lg",
                          "transition-all duration-300 ease-out",
                          slideFrom, "opacity-0",
                          "group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100",
                          isTop ? "top-1.5" : "bottom-1.5",
                          isLeft && "left-1.5",
                          isCenter && "left-1/2 group-hover:-translate-x-1/2",
                          isRight && "right-1.5"
                        )}
                      >
                        <div className="w-[5px] h-[5px] rounded-full bg-primary shrink-0 mt-[1px]" />
                        <div className="flex flex-col gap-[3px]">
                          <div className="w-[28px] h-[4px] rounded-full bg-primary/80" />
                          <div className="w-[18px] h-[3px] rounded-full bg-primary/40" />
                        </div>
                      </div>
                    </button>
                    <span className="text-[11px] text-muted-foreground">
                      {pos.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Notification Sound Toggle */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-foreground">Notification Sound</span>
            <Switch
              checked={notificationSoundEnabled}
              onCheckedChange={setNotificationSoundEnabled}
            />
          </div>

          {/* Notification Sound Select */}
          <div className="space-y-2">
            <span className="text-sm text-muted-foreground">Notification Sound</span>
            <Select
              value={notificationSound}
              onValueChange={(v) => {
                setNotificationSound(v)
                playNotificationSound(v, notificationVolume)
              }}
              disabled={!notificationSoundEnabled}
            >
              <SelectTrigger className="w-full bg-secondary/50 border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOUND_OPTIONS.filter((s) => s.value !== "none").map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Wallet Tracking Sound */}
          <div className="space-y-2">
            <span className="text-sm text-muted-foreground">Wallet Tracking Sound</span>
            <Select value={walletTrackingSound} onValueChange={(v) => {
                setWalletTrackingSound(v)
                playNotificationSound(v, notificationVolume)
              }}>
              <SelectTrigger className="w-full bg-secondary/50 border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOUND_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* News Notification Sound */}
          <div className="space-y-2">
            <span className="text-sm text-muted-foreground">News Notification Sound</span>
            <Select value={newsNotificationSound} onValueChange={(v) => {
                setNewsNotificationSound(v)
                playNotificationSound(v, notificationVolume)
              }}>
              <SelectTrigger className="w-full bg-secondary/50 border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOUND_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notification Volume */}
          <div className="space-y-3">
            <span className="text-sm text-foreground">Notification Volume</span>
            <Slider
              value={[notificationVolume]}
              onValueChange={(v) => setNotificationVolume(v[0])}
              onValueCommit={(v) => {
                playNotificationSound(notificationSound, v[0])
              }}
              min={0}
              max={100}
              step={10}
              className="w-full"
            />
          </div>

          {/* Order Book Flash Animations */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-foreground">Order Book Flash Animations</span>
            <Switch
              checked={orderBookFlashAnimations}
              onCheckedChange={setOrderBookFlashAnimations}
            />
          </div>

          {/* Trades Flash Animations */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-foreground">Trades Flash Animations</span>
            <Switch
              checked={tradesFlashAnimations}
              onCheckedChange={setTradesFlashAnimations}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => onOpenChange(false)}
              className="flex-1 py-2.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isPending}
              className="flex-1 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isPending ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
