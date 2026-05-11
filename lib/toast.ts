/**
 * Preferences-aware toast wrapper.
 *
 * Re-exports sonner's `toast` but applies user notification preferences:
 *  - displayNotifications: false → suppresses all toasts
 *  - plays the configured notification sound at the configured volume
 *
 * Import `toast` from "@/lib/toast" instead of "sonner" to get this behavior.
 * Use `toast.raw` to bypass preferences (e.g. for settings preview).
 */
import { toast as sonnerToast, type ExternalToast } from "sonner"
import { playNotificationSound } from "@/lib/sounds"

// ── Module-level preferences state (synced from React tree) ──

let _displayNotifications = true
let _notificationSound = "chime"
let _walletTrackingSound = "nudge"
let _newsNotificationSound = "pop"
let _notificationVolume = 70

export function syncNotificationPreferences(prefs: {
  displayNotifications?: boolean
  notificationSound?: string
  walletTrackingSound?: string
  newsNotificationSound?: string
  notificationVolume?: number
}) {
  if (prefs.displayNotifications !== undefined) _displayNotifications = prefs.displayNotifications
  if (prefs.notificationSound) _notificationSound = prefs.notificationSound
  if (prefs.walletTrackingSound) _walletTrackingSound = prefs.walletTrackingSound
  if (prefs.newsNotificationSound) _newsNotificationSound = prefs.newsNotificationSound
  if (prefs.notificationVolume !== undefined) _notificationVolume = prefs.notificationVolume
}

// ── Sound category helpers ──

type SoundCategory = "notification" | "wallet" | "news" | "silent"

function getSoundForCategory(category: SoundCategory): string {
  switch (category) {
    case "wallet":
      return _walletTrackingSound
    case "news":
      return _newsNotificationSound
    case "silent":
      return "none"
    default:
      return _notificationSound
  }
}

function playSoundForCategory(category: SoundCategory) {
  const sound = getSoundForCategory(category)
  if (sound !== "none") {
    playNotificationSound(sound, _notificationVolume)
  }
}

// ── Wrapped toast functions ──

type ToastMessage = string | React.ReactNode
type ToastData = ExternalToast & { soundCategory?: SoundCategory }

function wrappedToast(message: ToastMessage, data?: ToastData) {
  if (!_displayNotifications) return
  const { soundCategory = "notification", ...rest } = data ?? {}
  playSoundForCategory(soundCategory)
  return sonnerToast(message, rest)
}

function wrappedSuccess(message: ToastMessage, data?: ToastData) {
  if (!_displayNotifications) return
  const { soundCategory = "notification", ...rest } = data ?? {}
  playSoundForCategory(soundCategory)
  return sonnerToast.success(message, rest)
}

function wrappedError(message: ToastMessage, data?: ToastData) {
  if (!_displayNotifications) return
  const { soundCategory = "silent", ...rest } = data ?? {}
  playSoundForCategory(soundCategory)
  return sonnerToast.error(message, rest)
}

function wrappedInfo(message: ToastMessage, data?: ToastData) {
  if (!_displayNotifications) return
  const { soundCategory = "notification", ...rest } = data ?? {}
  playSoundForCategory(soundCategory)
  return sonnerToast.info(message, rest)
}

function wrappedWarning(message: ToastMessage, data?: ToastData) {
  if (!_displayNotifications) return
  const { soundCategory = "notification", ...rest } = data ?? {}
  playSoundForCategory(soundCategory)
  return sonnerToast.warning(message, rest)
}

// ── Export ──

export const toast = Object.assign(wrappedToast, {
  success: wrappedSuccess,
  error: wrappedError,
  info: wrappedInfo,
  warning: wrappedWarning,
  /** Bypass preferences — use sonner directly (e.g. for previews) */
  raw: sonnerToast,
  /** Forward sonner utilities */
  dismiss: sonnerToast.dismiss,
  promise: sonnerToast.promise,
  loading: sonnerToast.loading,
  custom: sonnerToast.custom,
  message: sonnerToast.message,
})
