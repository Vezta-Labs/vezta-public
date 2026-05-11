"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { IconPicker, getIconComponent } from "./icon-picker"
import { useWalletListControllerCreateList } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerCreateList"
import { walletListControllerGetUserListsQueryKey } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerGetUserLists"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

interface ManualListModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: () => void
}

export function ManualListModal({
  open,
  onOpenChange,
  onCreated,
}: ManualListModalProps) {
  const queryClient = useQueryClient()
  const { mutate: createList, isPending } = useWalletListControllerCreateList()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [iconId, setIconId] = useState("star")

  const handleCreate = () => {
    if (!name.trim()) {
      toast.error("Please enter a list name")
      return
    }

    createList(
      {
        data: {
          name: name.trim(),
          description: description.trim() || undefined,
          type: "STATIC",
          icon: iconId,
        } as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: walletListControllerGetUserListsQueryKey() })
          toast.success(`List "${name}" created`)
          setName("")
          setDescription("")
          setIconId("star")
          onCreated?.()
          onOpenChange(false)
        },
        onError: (err) => {
          toast.error(err.message || "Failed to create list")
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] bg-card border-border p-0 gap-0">
        <DialogHeader className="p-5 pb-4 border-b border-border">
          <DialogTitle className="text-base">Create Manual List</DialogTitle>
          <DialogDescription className="sr-only">
            Create a custom wallet list and add traders manually
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 grid gap-4">
          <div className="flex items-start gap-3">
            <IconPicker
              value={iconId}
              onChange={setIconId}
              trigger={
                <button
                  type="button"
                  className="flex items-center justify-center w-10 h-10 rounded-lg border border-border bg-secondary hover:bg-secondary/80 transition-colors"
                >
                  {(() => {
                    const Icon = getIconComponent(iconId)
                    return <Icon className="h-5 w-5 text-primary" />
                  })()}
                </button>
              }
            />
            <div className="flex-1">
              <label className="text-xs text-muted-foreground mb-1.5 block">
                List Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., My Watchlist"
                className="h-9"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">
              Description <span className="text-muted-foreground/50">(optional)</span>
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this list for?"
              className="resize-none h-20"
              style={{ resize: "none", minHeight: "80px" }}
            />
          </div>
        </div>

        <div className="p-5 pt-3 border-t border-border flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!name.trim() || isPending}>
            {isPending ? "Creating..." : "Create List"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
