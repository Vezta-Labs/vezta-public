"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { CheckCircle2, Mail } from "lucide-react"

type EmailStep = "input" | "code" | "success"

export function EmailVerificationModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [step, setStep] = useState<EmailStep>("input")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState(["", "", "", "", "", ""])

  function handleCodeChange(index: number, value: string) {
    if (value.length > 1) return
    const newCode = [...code]
    newCode[index] = value
    setCode(newCode)
    // Auto-focus next input
    if (value && index < 5) {
      const next = document.getElementById(`code-${index + 1}`)
      next?.focus()
    }
  }

  function reset() {
    setStep("input")
    setEmail("")
    setCode(["", "", "", "", "", ""])
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
        if (!v) reset()
      }}
    >
      <DialogContent className="sm:max-w-[480px]">
        {step === "input" && (
          <>
            <DialogHeader>
              <div className="mx-auto mb-2">
                <Mail className="h-10 w-10 text-primary" />
              </div>
              <DialogTitle className="text-center">
                Verify Your Email
              </DialogTitle>
              <DialogDescription className="text-center">
                Add an email for account recovery and notifications
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button
                className="w-full bg-primary text-primary-foreground font-semibold"
                onClick={() => setStep("code")}
                disabled={!email.includes("@")}
              >
                Send Code
              </Button>
            </div>
          </>
        )}

        {step === "code" && (
          <>
            <DialogHeader>
              <DialogTitle className="text-center">
                Enter Verification Code
              </DialogTitle>
              <DialogDescription className="text-center">
                We sent a 6-digit code to {email}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex justify-center gap-2">
                {code.map((digit, i) => (
                  <input
                    key={i}
                    id={`code-${i}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleCodeChange(i, e.target.value)}
                    className="h-12 w-10 text-center text-xl font-mono border border-input bg-transparent rounded-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
                  />
                ))}
              </div>
              <Button
                className="w-full bg-primary text-primary-foreground font-semibold"
                onClick={() => setStep("success")}
                disabled={code.some((d) => !d)}
              >
                Verify
              </Button>
              <button
                onClick={() => setStep("input")}
                className="block mx-auto text-sm text-primary hover:underline"
              >
                Resend Code
              </button>
            </div>
          </>
        )}

        {step === "success" && (
          <>
            <DialogHeader>
              <div className="mx-auto mb-2">
                <CheckCircle2 className="h-12 w-12 text-success" />
              </div>
              <DialogTitle className="text-center">
                Email Verified!
              </DialogTitle>
              <DialogDescription className="text-center">
                {email} has been verified successfully
              </DialogDescription>
            </DialogHeader>
            <Button
              className="w-full bg-primary text-primary-foreground font-semibold"
              onClick={() => onOpenChange(false)}
            >
              Continue
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
