"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Upload, User, Twitter, MessageCircle, X } from "lucide-react"
import { toast } from "@/lib/toast"
import { useGetProfile } from "@/lib/api/gen/hooks/userController/useGetProfile"
import { useUpdateProfile } from "@/lib/api/gen/hooks/userController/useUpdateProfile"
import { useQueryClient } from "@tanstack/react-query"
import { getProfileQueryKey } from "@/lib/api/gen/hooks/userController/useGetProfile"
import { useGravatarUrl } from "@/hooks/use-gravatar-url"

export function SettingsProfile({ onVerifyEmailClick }: { onVerifyEmailClick?: () => void }) {
  const queryClient = useQueryClient()
  const { data: profile } = useGetProfile()

  const [displayName, setDisplayName] = useState("")
  const [bio, setBio] = useState("")
  const [email, setEmail] = useState("")
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [xUsername, setXUsername] = useState("")
  const [discordUsername, setDiscordUsername] = useState("")
  const [telegramUsername, setTelegramUsername] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const gravatarUrl = useGravatarUrl(profile?.email)

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName ?? "")
      setBio(profile.bio ?? "")
      setEmail(profile.email ?? "")
      if (profile.avatarUrl) setAvatarPreview(profile.avatarUrl)
      setXUsername(profile.xUsername ?? "")
      setDiscordUsername(profile.discordUsername ?? "")
      setTelegramUsername(profile.telegramUsername ?? "")
    }
  }, [profile])

  const { mutate: updateProfile, isPending } = useUpdateProfile({
    mutation: {
      onSuccess: () => {
        toast.success("Profile updated")
        queryClient.invalidateQueries({ queryKey: getProfileQueryKey() })
      },
      onError: () => toast.error("Failed to update profile"),
    },
  })

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 200 * 1024) {
      toast.error("Image must be under 200KB")
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => {
      const dataUrl = reader.result as string
      setAvatarPreview(dataUrl)
    }
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    updateProfile({
      data: {
        displayName: displayName || undefined,
        bio: bio || undefined,
        ...(avatarPreview && avatarPreview !== profile?.avatarUrl && { avatarUrl: avatarPreview }),
        xUsername: xUsername || "",
        discordUsername: discordUsername || "",
        telegramUsername: telegramUsername || "",
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between w-full">
        <h2 className="text-2xl font-bold text-foreground">Profile</h2>
        <Button
          className="bg-primary text-primary-foreground font-semibold px-6 hover:bg-primary/90"
          onClick={handleSave}
          disabled={isPending}
        >
          {isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="flex flex-col gap-6 p-7 bg-card border border-border rounded-lg">
        {/* Avatar Row */}
        <div className="flex items-center gap-5 w-full">
          <div className="h-[72px] w-[72px] shrink-0 rounded-full bg-secondary border-2 border-border flex items-center justify-center overflow-hidden">
            {(avatarPreview || gravatarUrl) ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={avatarPreview ?? gravatarUrl} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              <User className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
          <div className="flex flex-col gap-2 items-start">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">Profile Picture</span>
              <span className="text-[13px] text-muted-foreground">
                Upload a custom avatar or use your wallet identicon
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleAvatarUpload}
            />
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5 h-8 border border-border"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs font-medium text-foreground">Upload Image</span>
            </Button>
          </div>
        </div>

        <div className="h-[1px] w-full bg-border" />

        {/* Fields Grid */}
        <div className="grid grid-cols-2 gap-6 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-5 w-full">
            <div className="flex flex-col gap-2 w-full">
              <label className="text-[13px] font-semibold text-foreground">Display Name</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="anon_trader"
                className="bg-secondary border-border h-10 px-3.5"
              />
            </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-5 w-full">
            <div className="flex flex-col gap-2 w-full">
              <label className="text-[13px] font-semibold text-foreground">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Prediction market enthusiast"
                maxLength={160}
                className="w-full h-20 rounded-md border border-border bg-secondary px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none resize-none"
              />
            </div>
            <div className="flex flex-col gap-2 w-full">
              <div className="flex items-center justify-between w-full">
                <label className="text-[13px] font-semibold text-foreground">Email</label>
                {profile?.emailVerified && (
                  <span className="text-xs font-medium text-success">Verified</span>
                )}
              </div>
              <div className="flex items-center gap-2 w-full">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="bg-secondary border-border h-10 px-3.5 flex-1"
                  disabled
                />
                <Button
                  variant="secondary"
                  className="shrink-0 h-10 border border-border"
                  onClick={onVerifyEmailClick}
                >
                  {profile?.emailVerified ? "Change" : "Verify"}
                </Button>
              </div>
              <span className="text-xs text-muted-foreground">
                Used for market resolution and comment notifications
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Connected Accounts */}
      <div className="flex flex-col gap-6 p-7 bg-card border border-border rounded-lg">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold text-foreground">Connected Accounts</h3>
          <p className="text-[13px] text-muted-foreground">
            Link your social accounts to earn bonus points and build your trader profile
          </p>
        </div>

        <div className="h-[1px] w-full bg-border" />

        <div className="flex flex-col gap-4">
          {/* X (Twitter) */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-md bg-secondary border border-border flex items-center justify-center">
              <svg className="h-4 w-4 text-foreground" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </div>
            <div className="flex-1">
              <label className="text-[13px] font-semibold text-foreground">X (Twitter)</label>
              <Input
                value={xUsername}
                onChange={(e) => setXUsername(e.target.value)}
                placeholder="@username"
                className="bg-secondary border-border h-9 px-3 mt-1 text-sm"
              />
            </div>
            {xUsername && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 mt-5"
                onClick={() => setXUsername("")}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {/* Discord */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-md bg-secondary border border-border flex items-center justify-center">
              <svg className="h-4 w-4 text-foreground" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z" />
              </svg>
            </div>
            <div className="flex-1">
              <label className="text-[13px] font-semibold text-foreground">Discord</label>
              <Input
                value={discordUsername}
                onChange={(e) => setDiscordUsername(e.target.value)}
                placeholder="username#1234"
                className="bg-secondary border-border h-9 px-3 mt-1 text-sm"
              />
            </div>
            {discordUsername && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 mt-5"
                onClick={() => setDiscordUsername("")}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {/* Telegram */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-md bg-secondary border border-border flex items-center justify-center">
              <svg className="h-4 w-4 text-foreground" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
              </svg>
            </div>
            <div className="flex-1">
              <label className="text-[13px] font-semibold text-foreground">Telegram</label>
              <Input
                value={telegramUsername}
                onChange={(e) => setTelegramUsername(e.target.value)}
                placeholder="@username"
                className="bg-secondary border-border h-9 px-3 mt-1 text-sm"
              />
            </div>
            {telegramUsername && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 mt-5"
                onClick={() => setTelegramUsername("")}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
