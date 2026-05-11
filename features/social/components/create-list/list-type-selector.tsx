"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Sparkles, ListTodo, ChevronRight } from "lucide-react"

interface ListTypeSelectorProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectDynamic: () => void
  onSelectManual: () => void
}

export function ListTypeSelector({
  open,
  onOpenChange,
  onSelectDynamic,
  onSelectManual,
}: ListTypeSelectorProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border p-0 gap-0">
        <DialogHeader className="p-5 pb-4 border-b border-border">
          <DialogTitle className="text-base">Create List</DialogTitle>
          <DialogDescription className="sr-only">
            Choose how you want to create your wallet list
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 grid gap-3">
          <button
            onClick={() => {
              onSelectDynamic()
              onOpenChange(false)
            }}
            className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:bg-secondary/50 hover:border-primary/30 transition-all group text-left"
          >
            <div className="h-10 w-10 rounded-lg bg-info/10 flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5 text-info" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-foreground">Dynamic List</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Auto-populated from top traders based on filters
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </button>

          <button
            onClick={() => {
              onSelectManual()
              onOpenChange(false)
            }}
            className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:bg-secondary/50 hover:border-primary/30 transition-all group text-left"
          >
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <ListTodo className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-foreground">Manual List</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Create your own custom list and add traders manually
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
