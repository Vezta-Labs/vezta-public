"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

import { Bell, Mail, Smartphone, Clock, Trash2, Pencil, X } from "lucide-react"
import { toast } from "@/lib/toast"

type AlertItem = {
  id: string
  condition: "above" | "below"
  price: string
  channels: { inApp: boolean; push: boolean; email: boolean }
}

export function PriceAlertModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [alertType, setAlertType] = useState<"above" | "below">("above")
  const [price, setPrice] = useState("")
  const [inApp, setInApp] = useState(true)
  const [email, setEmail] = useState(false)
  const [push, setPush] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [alerts, setAlerts] = useState<AlertItem[]>([
    { id: "1", condition: "above", price: "50.0", channels: { inApp: true, push: true, email: false } },
  ])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border p-0 gap-0 overflow-hidden">
        <div className="p-6 border-b border-border bg-secondary/30 relative">
          <DialogHeader className="space-y-1">
            <div className="flex items-center gap-2 mb-2 pr-8">
              <Bell className="h-4 w-4 text-primary" />
              <DialogTitle className="text-lg font-bold uppercase tracking-wider italic">Create Price Alert</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground font-medium uppercase tracking-widest leading-relaxed">
              Will Trump win the 2028 Presidential Election?
            </DialogDescription>
          </DialogHeader>
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-6 right-6 h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Alert type */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Alert Condition</label>
            <div className="flex gap-2">
              {(["above", "below"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setAlertType(type)}
                  className={cn(
                    "flex-1 h-10 rounded-sm border text-[11px] font-bold uppercase tracking-widest transition-all",
                    alertType === type
                      ? "bg-primary text-primary-foreground border-primary shadow-[0_0_15px_rgba(212,255,43,0.2)]"
                      : "bg-secondary border-border text-muted-foreground hover:text-foreground hover:border-muted-foreground/50"
                  )}
                >
                  Price Goes {type}
                </button>
              ))}
            </div>
          </div>

          {/* Price Input */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Target Price</label>
              <span className="text-[10px] font-bold text-primary uppercase tracking-widest">
                Current: 42.0¢
              </span>
            </div>
            <div className="relative">
              <Input
                type="number"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-12 bg-secondary border-border font-mono text-lg pl-4 pr-12 focus-visible:ring-primary/50"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">¢</span>
            </div>
            {/* Quick Presets */}
            <div className="flex gap-2">
              {[10, 25, 50, 75, 90].map(p => (
                <button 
                  key={p}
                  onClick={() => setPrice(p.toString())}
                  className="flex-1 h-7 bg-secondary/50 border border-border rounded-sm text-[10px] font-bold text-muted-foreground hover:text-foreground hover:border-muted-foreground/50 transition-colors"
                >
                  {p}¢
                </button>
              ))}
            </div>
          </div>

          {/* Notification method */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Notification Channels</label>
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => setInApp(!inApp)}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 p-3 rounded-sm border transition-all",
                  inApp ? "bg-primary/5 border-primary/40 text-primary" : "bg-secondary/50 border-border text-muted-foreground"
                )}
              >
                <Bell className="h-4 w-4" />
                <span className="text-[9px] font-bold uppercase tracking-tighter">In-App</span>
              </button>
              <button 
                onClick={() => setPush(!push)}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 p-3 rounded-sm border transition-all",
                  push ? "bg-primary/5 border-primary/40 text-primary" : "bg-secondary/50 border-border text-muted-foreground"
                )}
              >
                <Smartphone className="h-4 w-4" />
                <span className="text-[9px] font-bold uppercase tracking-tighter">Push</span>
              </button>
              <button 
                onClick={() => setEmail(!email)}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 p-3 rounded-sm border transition-all",
                  email ? "bg-primary/5 border-primary/40 text-primary" : "bg-secondary/50 border-border text-muted-foreground"
                )}
              >
                <Mail className="h-4 w-4" />
                <span className="text-[9px] font-bold uppercase tracking-tighter">Email</span>
              </button>
            </div>
          </div>

          {/* Expiry */}
          <div className="flex items-center justify-between p-3 bg-secondary/30 border border-border rounded-sm">
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Alert Expiry</span>
            </div>
            <select className="bg-transparent text-[10px] font-bold uppercase tracking-widest text-foreground outline-none cursor-pointer">
              <option>Never</option>
              <option>24 Hours</option>
              <option>7 Days</option>
              <option>30 Days</option>
            </select>
          </div>

          {/* Existing Alerts List */}
          {alerts.length > 0 && (
            <div className="pt-2">
              <h4 className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Active Alerts ({alerts.length})</h4>
              <div className="flex flex-col gap-1.5">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={cn(
                      "flex items-center justify-between p-2 bg-secondary/20 border rounded-sm transition-colors",
                      editingId === alert.id ? "border-primary/40" : "border-border/50"
                    )}
                  >
                    <span className="text-[10px] font-medium text-foreground">
                      Price {alert.condition === "above" ? "Above" : "Below"} {alert.price}¢
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        className="text-muted-foreground hover:text-primary transition-colors"
                        onClick={() => {
                          setEditingId(alert.id)
                          setAlertType(alert.condition)
                          setPrice(alert.price)
                          setInApp(alert.channels.inApp)
                          setPush(alert.channels.push)
                          setEmail(alert.channels.email)
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        className="text-muted-foreground hover:text-destructive transition-colors"
                        onClick={() => {
                          setAlerts(alerts.filter(a => a.id !== alert.id))
                          if (editingId === alert.id) setEditingId(null)
                          toast.success("Alert deleted")
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 shadow-[0_0_20px_rgba(212,255,43,0.15)] hover:shadow-[0_0_25px_rgba(212,255,43,0.25)] transition-all"
            disabled={!price}
            onClick={() => {
              if (editingId) {
                setAlerts(alerts.map(a => a.id === editingId
                  ? { ...a, condition: alertType, price, channels: { inApp, push, email } }
                  : a
                ))
                setEditingId(null)
                toast.success("Alert updated")
              } else {
                setAlerts([...alerts, {
                  id: Date.now().toString(),
                  condition: alertType,
                  price,
                  channels: { inApp, push, email },
                }])
                toast.success("Alert created")
              }
              setPrice("")
            }}
          >
            {editingId ? "Update Price Alert" : "Create Price Alert"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
