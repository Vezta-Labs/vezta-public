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
import { Check, User, FileText, Camera, ShieldCheck, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export function KycFlowModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [step, setStep] = useState(1)
  const totalSteps = 4

  const steps = [
    { id: 1, title: "Identity", icon: User },
    { id: 2, title: "Document", icon: FileText },
    { id: 3, title: "Selfie", icon: Camera },
    { id: 4, title: "Review", icon: ShieldCheck },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border p-0 gap-0 overflow-hidden">
        {/* Progress Header */}
        <div className="p-6 border-b border-border bg-secondary/30">
          <div className="flex items-center justify-between mb-6">
            {steps.map((s, i) => (
              <div key={s.id} className="flex items-center flex-1 last:flex-none">
                <div className={cn(
                  "h-8 w-8 rounded-full flex items-center justify-center border transition-all",
                  step >= s.id ? "bg-primary border-primary text-primary-foreground" : "bg-secondary border-border text-muted-foreground"
                )}>
                  {step > s.id ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                </div>
                {i < steps.length - 1 && (
                  <div className={cn(
                    "h-[2px] flex-1 mx-2",
                    step > s.id ? "bg-primary" : "bg-border"
                  )} />
                )}
              </div>
            ))}
          </div>
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-lg font-bold uppercase tracking-wider italic">
              KYC Verification — Step {step}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground font-medium uppercase tracking-widest leading-relaxed">
              {step === 1 && "Select your identity document type."}
              {step === 2 && "Upload a clear photo of your document."}
              {step === 3 && "Take a selfie to verify your identity."}
              {step === 4 && "Review and submit your information."}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-8 min-h-[320px] flex flex-col">
          {step === 1 && (
            <div className="grid grid-cols-1 gap-3">
              {["Passport", "Driver's License", "National ID Card"].map(type => (
                <button 
                  key={type}
                  onClick={() => setStep(2)}
                  className="flex items-center justify-between p-4 bg-secondary/50 border border-border rounded-sm hover:border-primary/50 hover:bg-primary/5 transition-all group"
                >
                  <span className="text-sm font-bold uppercase tracking-widest">{type}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="flex-1 flex flex-col gap-6">
              <div className="aspect-[1.6/1] border-2 border-dashed border-border rounded-sm flex flex-col items-center justify-center gap-4 bg-secondary/20 hover:bg-secondary/40 transition-colors cursor-pointer">
                <FileText className="h-10 w-10 text-muted-foreground" />
                <div className="text-center">
                  <p className="text-xs font-bold uppercase tracking-widest">Upload Front of Document</p>
                  <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-tighter">JPG, PNG or PDF (Max 5MB)</p>
                </div>
              </div>
              <Button onClick={() => setStep(3)} className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12">
                Continue
              </Button>
            </div>
          )}

          {step === 3 && (
            <div className="flex-1 flex flex-col gap-6">
              <div className="aspect-square rounded-full border-4 border-border overflow-hidden bg-secondary/40 relative mx-auto w-48">
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                  <Camera className="h-8 w-8 text-muted-foreground" />
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Position Face Here</span>
                </div>
              </div>
              <div className="space-y-4">
                <p className="text-[10px] text-center text-muted-foreground uppercase tracking-widest leading-relaxed">
                  Make sure your face is well-lit and clearly visible within the frame.
                </p>
                <Button onClick={() => setStep(4)} className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12">
                  Take Photo
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex-1 flex flex-col gap-6">
              <div className="space-y-4 bg-secondary/30 border border-border rounded-sm p-4">
                <div className="flex justify-between items-center border-b border-border/50 pb-2">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Document Type</span>
                  <span className="text-xs font-bold">Passport</span>
                </div>
                <div className="flex justify-between items-center border-b border-border/50 pb-2">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Full Name</span>
                  <span className="text-xs font-bold">Anderson Smith</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Status</span>
                  <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Ready to Submit</span>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="h-4 w-4 border border-primary rounded-sm mt-0.5 flex items-center justify-center">
                    <Check className="h-3 w-3 text-primary" />
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    I confirm that the information provided is accurate and I agree to the <span className="text-primary cursor-pointer">Identity Verification Terms</span>.
                  </p>
                </div>
                <Button onClick={() => onOpenChange(false)} className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 shadow-[0_0_20px_rgba(212,255,43,0.15)]">
                  Submit Verification
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-secondary/10 border-t border-border flex items-center justify-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Secure & Encrypted Verification</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
