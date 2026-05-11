"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription
} from "@/components/ui/dialog"
import { Plus, Trash2, Zap, Layers, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

export function BatchOrderModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [orders, setOrders] = useState([
    { id: 1, side: "yes", amount: "100", price: "42.5" },
    { id: 2, side: "no", amount: "250", price: "57.5" },
  ])

  const addOrder = () => {
    setOrders([...orders, { id: Date.now(), side: "yes", amount: "", price: "" }])
  }

  const removeOrder = (id: number) => {
    setOrders(orders.filter(o => o.id !== id))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] bg-card border-border p-0 gap-0 overflow-hidden">
        <div className="p-6 border-b border-border bg-secondary/30">
          <DialogHeader className="space-y-1">
            <div className="flex items-center gap-2 mb-2">
              <Layers className="h-4 w-4 text-primary" />
              <DialogTitle className="text-lg font-bold uppercase tracking-wider italic">Batch Order Execution</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground font-medium uppercase tracking-widest leading-relaxed">
              Execute multiple orders in a single atomic transaction.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
          {/* Market Selector */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Target Market</label>
            <div className="flex items-center justify-between p-3 bg-secondary border border-border rounded-sm">
              <span className="text-sm font-bold">Will Trump win the 2028 Presidential Election?</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>

          {/* Orders List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Order List ({orders.length})</label>
              <button 
                onClick={addOrder}
                className="flex items-center gap-1.5 text-[10px] font-bold text-primary uppercase tracking-widest hover:text-primary/80 transition-colors"
              >
                <Plus className="h-3 w-3" />
                Add Order
              </button>
            </div>
            
            <div className="space-y-3">
              {orders.map((order, idx) => (
                <div key={order.id} className="bg-secondary/30 border border-border rounded-sm p-4 space-y-4 relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Order #{idx + 1}</span>
                    <button 
                      onClick={() => removeOrder(order.id)}
                      className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-3">
                      <select className="w-full h-10 bg-secondary border border-border rounded-sm text-xs font-bold uppercase tracking-widest px-2 outline-none">
                        <option value="yes">YES</option>
                        <option value="no">NO</option>
                      </select>
                    </div>
                    <div className="col-span-5">
                      <div className="relative">
                        <Input 
                          placeholder="Amount" 
                          value={order.amount}
                          className="h-10 bg-secondary border-border font-mono text-xs pr-12"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground">USDC</span>
                      </div>
                    </div>
                    <div className="col-span-4">
                      <div className="relative">
                        <Input 
                          placeholder="Price" 
                          value={order.price}
                          className="h-10 bg-secondary border-border font-mono text-xs pr-8"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground">¢</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 bg-secondary/20 border-t border-border space-y-6">
          {/* Summary */}
          <div className="space-y-3">
            <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Batch Summary</span>
              <span>350 USDC Total</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-primary/5 border border-primary/20 rounded-sm">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Estimated Payout</span>
                <span className="text-lg font-bold font-mono text-primary">$824.50</span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Avg. Price</span>
                <span className="text-sm font-bold font-mono text-foreground">42.4¢</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Button className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 gap-2 shadow-[0_0_20px_rgba(212,255,43,0.15)]">
              <Zap className="h-4 w-4 fill-current" />
              Execute Batch Order
            </Button>
            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground uppercase tracking-widest font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                Atomic Execution
              </div>
              <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground uppercase tracking-widest font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                ZK Shielded
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
