"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Copy, Eye, EyeOff, ExternalLink, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "@/lib/toast"
import { useCreateApiKey } from "@/lib/api/gen/hooks/userController/useCreateApiKey"
import { useRevokeApiKey } from "@/lib/api/gen/hooks/userController/useRevokeApiKey"
import { useGetApiKeys, getApiKeysQueryKey } from "@/lib/api/gen/hooks/userController/useGetApiKeys"
import { useGetPreferences } from "@/lib/api/gen/hooks/userController/useGetPreferences"
import { useUpdatePreferences } from "@/lib/api/gen/hooks/userController/useUpdatePreferences"
import { useQueryClient } from "@tanstack/react-query"

export function SettingsApi() {
  const queryClient = useQueryClient()
  const [showKey, setShowKey] = useState(false)
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null)
  const [webhookUrl, setWebhookUrl] = useState("")

  const { data: keysData } = useGetApiKeys()
  const { data: prefs } = useGetPreferences()

  useEffect(() => {
    if (prefs?.webhookUrl) setWebhookUrl(prefs.webhookUrl as string)
  }, [prefs])

  const activeKey = (keysData as { keys?: { id: string; label: string; keyPrefix: string; createdAt: string; lastUsedAt: string | null }[] })?.keys?.[0]
  const displayKey = newlyCreatedKey ?? (activeKey ? `${activeKey.keyPrefix}${'*'.repeat(40)}` : "")

  const invalidateKeys = () => queryClient.invalidateQueries({ queryKey: getApiKeysQueryKey() })

  const { mutate: createKey, isPending: isCreating } = useCreateApiKey({
    mutation: {
      onSuccess: (data: { key?: string; id?: string }) => {
        if (data?.key) {
          setNewlyCreatedKey(data.key)
          setShowKey(true)
        }
        invalidateKeys()
        toast.success("API key generated")
      },
      onError: () => toast.error("Failed to generate API key"),
    },
  })

  const { mutate: revokeKey, isPending: isRevoking } = useRevokeApiKey({
    mutation: {
      onSuccess: () => {
        setNewlyCreatedKey(null)
        setShowKey(false)
        invalidateKeys()
        toast.success("API key revoked")
      },
      onError: () => toast.error("Failed to revoke API key"),
    },
  })

  const { mutate: updatePrefs, isPending: isSaving } = useUpdatePreferences({
    mutation: {
      onSuccess: () => toast.success("API settings saved"),
      onError: () => toast.error("Failed to save settings"),
    },
  })

  const handleSave = () => {
    updatePrefs({
      data: {
        webhookUrl: webhookUrl || undefined,
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-foreground">API Access</h2>
          <div className="bg-primary-tint-20 text-primary px-2 py-0.5 rounded text-xs font-bold">
            PRO
          </div>
        </div>
        <Button
          className="bg-primary text-primary-foreground font-semibold px-6 hover:bg-primary/90"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="flex flex-col gap-6 p-7 bg-card border border-border rounded-lg">
        <div className="flex flex-col gap-3 w-full">
          <div className="flex flex-col">
            <span className="text-[15px] font-semibold text-foreground">API Key</span>
            <span className="text-xs text-muted-foreground mt-1">
              Use this key to authenticate API requests. Keep it secret.
            </span>
          </div>

          <div className="flex items-center gap-3 w-full">
            <div className="flex items-center justify-between bg-secondary border border-border rounded-md px-3.5 h-10 flex-1">
              <span className="text-[13px] font-mono text-foreground">
                {!displayKey
                  ? "No key generated"
                  : showKey && newlyCreatedKey
                    ? newlyCreatedKey
                    : `${displayKey.slice(0, 8)}${'*'.repeat(32)}`}
              </span>
              <div className="flex items-center gap-1">
                {newlyCreatedKey && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowKey(!showKey)}
                  >
                    {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                )}
                {displayKey && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      navigator.clipboard.writeText(newlyCreatedKey ?? displayKey)
                      toast.success("API key copied")
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            <Button
              variant="secondary"
              className="gap-1.5 h-10 border border-border px-5 shrink-0"
              onClick={() => createKey({ data: { label: "Default" } as never })}
              disabled={isCreating}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isCreating ? "animate-spin" : ""}`} />
              <span className="text-sm font-medium">{isCreating ? "Generating..." : activeKey ? "Regenerate" : "Generate"}</span>
            </Button>
            {activeKey && (
              <Button
                variant="secondary"
                className="gap-1.5 h-10 border border-destructive/30 px-4 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => revokeKey({ id: activeKey.id })}
                disabled={isRevoking}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="text-sm font-medium">{isRevoking ? "Revoking..." : "Revoke"}</span>
              </Button>
            )}
          </div>
        </div>

        <div className="h-[1px] w-full bg-border" />

        <div className="grid grid-cols-2 gap-6 w-full">
          <div className="flex flex-col gap-3 w-full">
            <span className="text-[15px] font-semibold text-foreground">Rate Limits</span>

            <div className="flex flex-col gap-2 w-full">
              <div className="flex items-center justify-between w-full">
                <span className="text-[13px] text-muted-foreground">Requests per minute</span>
                <span className="text-[13px] font-mono font-semibold text-foreground">100</span>
              </div>
              <div className="flex items-center justify-between w-full">
                <span className="text-[13px] text-muted-foreground">Requests per day</span>
                <span className="text-[13px] font-mono font-semibold text-foreground">10,000</span>
              </div>
              <div className="flex items-center justify-between w-full">
                <span className="text-[13px] text-muted-foreground">WebSocket connections</span>
                <span className="text-[13px] font-mono font-semibold text-foreground">5</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full">
            <div className="flex flex-col">
              <span className="text-[15px] font-semibold text-foreground">Webhook URL</span>
              <span className="text-xs text-muted-foreground mt-1">
                Receive real-time notifications for trades and market resolutions
              </span>
            </div>

            <Input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-server.com/webhook"
              className="bg-secondary border-border h-10 px-3.5"
            />

            <a href="https://docs.vezta.io" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 mt-1 hover:opacity-80 transition-opacity w-fit">
              <ExternalLink className="h-3.5 w-3.5 text-primary" />
              <span className="text-[13px] font-medium text-primary">View API Documentation</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
