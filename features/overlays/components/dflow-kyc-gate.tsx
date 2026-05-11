"use client"

import { ShieldCheck, FileCheck, Camera, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { useDflowKyc } from "@/hooks/use-dflow-kyc"

interface DflowKycGateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DflowKycGate({ open, onOpenChange }: DflowKycGateProps) {
  const { triggerVerification, isTriggering } = useDflowKyc()

  async function handleVerify() {
    try {
      await triggerVerification({})
    } catch {
      // Error handled by caller / toast at hook level
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] bg-card border-border p-0 gap-0 overflow-hidden">
        {/* KYC header */}
        <div className="p-6 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogHeader className="space-y-0.5">
                <DialogTitle className="text-sm font-bold uppercase tracking-wider italic">
                  Identity Verification Required
                </DialogTitle>
                <DialogDescription className="text-[11px] text-muted-foreground font-medium uppercase tracking-widest">
                  One-time verification for Kalshi markets
                </DialogDescription>
              </DialogHeader>
            </div>
          </div>
          <p className="text-xs text-muted-foreground font-display leading-relaxed">
            Kalshi markets require a one-time identity verification (~2 minutes). Your data is
            handled securely by{" "}
            <span className="text-foreground font-medium">DFlow Proof</span>.
          </p>
        </div>

        {/* What's needed */}
        <div className="p-6 space-y-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[1px] font-mono">
            What you&apos;ll need
          </p>
          <div className="space-y-2.5">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-sm bg-secondary/40 border border-border">
              <div className="h-7 w-7 rounded-sm bg-secondary/80 border border-border flex items-center justify-center shrink-0">
                <FileCheck className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs font-bold font-display">Government ID</p>
                <p className="text-[10px] text-muted-foreground font-display">
                  Passport, driver&apos;s license, or national ID
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-sm bg-secondary/40 border border-border">
              <div className="h-7 w-7 rounded-sm bg-secondary/80 border border-border flex items-center justify-center shrink-0">
                <Camera className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs font-bold font-display">Selfie</p>
                <p className="text-[10px] text-muted-foreground font-display">
                  A photo of your face to match your ID
                </p>
              </div>
            </div>
          </div>

          <Button
            onClick={handleVerify}
            disabled={isTriggering}
            className="w-full h-11 mt-2 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-xs hover:bg-primary/90 shadow-[0_0_20px_rgba(212,255,43,0.15)] disabled:opacity-50"
          >
            {isTriggering ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Signing message...
              </>
            ) : (
              "Verify Identity"
            )}
          </Button>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-secondary/10 border-t border-border flex items-center justify-center gap-2">
          <ShieldCheck className="h-3 w-3 text-muted-foreground" />
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
            Powered by DFlow Proof — Secure &amp; Encrypted
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}