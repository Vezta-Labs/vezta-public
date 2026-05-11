"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { VisuallyHidden } from "radix-ui"
import {
  CreditCard,
  X,
  CheckCircle2,
  XCircle,
  Loader2,
  Landmark,
  ArrowRight,
  Shield,
  Camera,
  FileText,
  Smartphone,
  Check,
  Circle,
  Clock,
  AlertTriangle,
  ExternalLink,
  Copy,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"

type FiatStep = "deposit" | "card" | "kyc" | "processing" | "success" | "failed"

const PAYMENT_METHODS = [
  { id: "card", label: "Credit / Debit Card", sub: "Visa, Mastercard • via MoonPay", icon: CreditCard },
  { id: "apple", label: "Apple Pay", sub: "Instant • via MoonPay", icon: Smartphone },
  { id: "google", label: "Google Pay", sub: "Instant • via MeldCrypto", icon: Smartphone },
  { id: "bank", label: "Bank Transfer", sub: "1-3 days • via MeldCrypto", icon: Landmark },
]

const AMOUNT_PRESETS = [25, 50, 100, 500]

const PROCESSING_STEPS = [
  { label: "Payment authorized", done: true },
  { label: "Identity verified", done: true },
  { label: "Purchasing SOL...", done: false, active: true },
  { label: "Sending to wallet", done: false },
]

const TROUBLESHOOTING_TIPS = [
  "Check your card has sufficient funds",
  "Contact your bank to allow international transactions",
  "Try a different payment method",
]

function StepBar({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex gap-1 px-5 pb-3">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-[3px] flex-1 rounded-full",
            i < current ? "bg-primary" : "bg-[#262626]"
          )}
        />
      ))}
    </div>
  )
}

function ModalHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string
  subtitle?: string
  onClose: () => void
}) {
  return (
    <div className="flex items-center justify-between px-5 py-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-bold font-display">{title}</h2>
        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      <button
        onClick={onClose}
        className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
      >
        <X className="h-3.5 w-3.5 text-muted-foreground" />
      </button>
    </div>
  )
}

function Divider() {
  return <div className="h-px w-full bg-border" />
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-bold text-muted-foreground tracking-[1px] font-display uppercase">
      {children}
    </span>
  )
}

// ── Step 1: Deposit ──────────────────────────────────────────────────
function DepositStep({
  amount,
  setAmount,
  paymentMethod,
  setPaymentMethod,
  onContinue,
  onClose,
}: {
  amount: string
  setAmount: (v: string) => void
  paymentMethod: string
  setPaymentMethod: (v: string) => void
  onContinue: () => void
  onClose: () => void
}) {
  const numAmount = parseFloat(amount) || 0
  const fee = numAmount > 0 ? 3.49 : 0
  const networkFee = numAmount > 0 ? 0.01 : 0
  const solRate = 140.95
  const solReceived = numAmount > 0 ? ((numAmount - fee - networkFee) / solRate).toFixed(3) : "0.000"

  return (
    <>
      <ModalHeader title="Add Funds" subtitle="Step 1 of 3" onClose={onClose} />
      <StepBar current={1} total={3} />
      <Divider />

      {/* Payment Methods */}
      <div className="flex flex-col gap-2 px-5 py-4">
        <SectionLabel>Payment Method</SectionLabel>
        {PAYMENT_METHODS.map((m) => {
          const Icon = m.icon
          const selected = paymentMethod === m.id
          return (
            <button
              key={m.id}
              onClick={() => setPaymentMethod(m.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-3 rounded-lg bg-secondary transition-all text-left",
                selected
                  ? "ring-1 ring-primary"
                  : "ring-1 ring-border hover:ring-muted-foreground/50"
              )}
            >
              <Icon className="h-5 w-5 text-muted-foreground shrink-0" />
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-sm font-semibold text-foreground">{m.label}</span>
                <span className="text-[11px] text-muted-foreground">{m.sub}</span>
              </div>
              {selected && <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />}
            </button>
          )
        })}
      </div>

      <Divider />

      {/* Amount */}
      <div className="flex flex-col gap-2.5 px-5 py-4">
        <SectionLabel>Amount</SectionLabel>
        <div className="flex items-center gap-3 bg-secondary rounded-lg px-4 py-3.5 ring-1 ring-border">
          <span className="text-muted-foreground font-mono text-lg">$</span>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="flex-1 bg-transparent text-xl font-mono font-bold text-foreground outline-none placeholder:text-muted-foreground/50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="text-sm text-muted-foreground font-medium">USD</span>
        </div>
        <div className="flex gap-2">
          {AMOUNT_PRESETS.map((preset) => (
            <button
              key={preset}
              onClick={() => setAmount(String(preset))}
              className={cn(
                "flex-1 h-8 rounded-md text-xs font-bold font-mono transition-colors",
                numAmount === preset
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground ring-1 ring-border"
              )}
            >
              ${preset}
            </button>
          ))}
        </div>
        {numAmount > 0 && (
          <p className="text-xs text-muted-foreground text-center">
            ≈ <span className="font-mono font-medium text-foreground">{solReceived} SOL</span>{" "}
            <span className="text-muted-foreground/60">(1 SOL = ${solRate})</span>
          </p>
        )}
      </div>

      <Divider />

      {/* Summary + CTA */}
      <div className="flex flex-col gap-2 px-5 py-4 flex-1 justify-end">
        {numAmount > 0 && (
          <div className="bg-secondary rounded-lg p-3.5 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">You pay</span>
              <span className="font-mono font-medium">${numAmount.toFixed(2)} USD</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Processing fee</span>
              <span className="font-mono text-muted-foreground">${fee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Network fee</span>
              <span className="font-mono text-muted-foreground">${networkFee.toFixed(2)}</span>
            </div>
            <div className="h-px bg-border" />
            <div className="flex justify-between font-bold">
              <span>You receive</span>
              <span className="font-mono text-primary">{solReceived} SOL</span>
            </div>
          </div>
        )}
        <button
          onClick={onContinue}
          disabled={numAmount <= 0}
          className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ArrowRight className="h-4 w-4" />
          Continue
        </button>
        <p className="text-[10px] text-[#555] text-center">
          Powered by MoonPay • Regulated & Secure
        </p>
      </div>
    </>
  )
}

// ── Step 2: Card Details ─────────────────────────────────────────────
function CardStep({
  amount,
  onContinue,
  onClose,
}: {
  amount: string
  onContinue: () => void
  onClose: () => void
}) {
  const numAmount = parseFloat(amount) || 0
  const fee = 3.49
  const total = numAmount + fee

  return (
    <>
      <ModalHeader title="Add Funds" subtitle="Step 2 of 3" onClose={onClose} />
      <StepBar current={2} total={3} />
      <Divider />

      {/* Card Details */}
      <div className="flex flex-col gap-3 px-5 py-4">
        <SectionLabel>Card Details</SectionLabel>

        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">Card Number</label>
          <div className="flex items-center bg-secondary rounded-lg px-4 py-3 ring-1 ring-border">
            <input
              placeholder="4532 •••• •••• 1234"
              className="flex-1 bg-transparent text-sm font-mono text-foreground outline-none placeholder:text-muted-foreground/50"
            />
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        <div className="flex gap-3">
          <div className="flex-1 space-y-1.5">
            <label className="text-xs text-muted-foreground">Expiry Date</label>
            <div className="bg-secondary rounded-lg px-4 py-3 ring-1 ring-border">
              <input
                placeholder="MM/YY"
                className="w-full bg-transparent text-sm font-mono text-foreground outline-none placeholder:text-muted-foreground/50"
              />
            </div>
          </div>
          <div className="flex-1 space-y-1.5">
            <label className="text-xs text-muted-foreground">CVV</label>
            <div className="flex items-center bg-secondary rounded-lg px-4 py-3 ring-1 ring-border">
              <input
                placeholder="•••"
                className="flex-1 bg-transparent text-sm font-mono text-foreground outline-none placeholder:text-muted-foreground/50"
              />
              <Shield className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">Cardholder Name</label>
          <div className="bg-secondary rounded-lg px-4 py-3 ring-1 ring-border">
            <input
              placeholder="ANDERSON SILVA"
              className="w-full bg-transparent text-sm font-mono text-foreground outline-none placeholder:text-muted-foreground/50 uppercase"
            />
          </div>
        </div>
      </div>

      <Divider />

      {/* Billing */}
      <div className="flex flex-col gap-3 px-5 py-4">
        <SectionLabel>Billing Address</SectionLabel>

        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">Country</label>
          <div className="flex items-center bg-secondary rounded-lg px-4 py-3 ring-1 ring-border">
            <span className="flex-1 text-sm text-foreground">United States</span>
            <svg className="h-4 w-4 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">ZIP Code</label>
          <div className="bg-secondary rounded-lg px-4 py-3 ring-1 ring-border">
            <input
              placeholder="10001"
              className="w-full bg-transparent text-sm font-mono text-foreground outline-none placeholder:text-muted-foreground/50"
            />
          </div>
        </div>
      </div>

      <Divider />

      {/* Summary + CTA */}
      <div className="flex flex-col gap-3 px-5 py-4 flex-1 justify-end">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-mono font-medium">${numAmount.toFixed(2)} USD</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Fee</span>
            <span className="font-mono text-muted-foreground">${fee.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>Total</span>
            <span className="font-mono">${total.toFixed(2)} USD</span>
          </div>
        </div>

        <button
          onClick={onContinue}
          className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
        >
          <Shield className="h-4 w-4" />
          Continue to Verification
        </button>
        <p className="text-[11px] text-[#555] text-center">
          Secured with 256-bit encryption
        </p>
      </div>
    </>
  )
}

// ── Step 3: KYC ──────────────────────────────────────────────────────
function KycStep({
  onContinue,
  onClose,
}: {
  onContinue: () => void
  onClose: () => void
}) {
  const [method, setMethod] = useState("selfie")
  const verifyMethods = [
    { id: "selfie", label: "Selfie + ID Photo", sub: "Fastest • 2 minutes", icon: Camera },
    { id: "docs", label: "Upload Documents", sub: "Manual review • 1-24 hours", icon: FileText },
    { id: "mobile", label: "Mobile Verification", sub: "SMS code + ID scan", icon: Smartphone },
  ]

  return (
    <>
      <ModalHeader title="Identity Verification" subtitle="Step 3 of 3" onClose={onClose} />
      <StepBar current={3} total={3} />
      <Divider />

      {/* Info Banner */}
      <div className="px-5 py-4">
        <div className="rounded-lg bg-primary/[0.04] ring-1 ring-primary/20 p-3.5 flex items-start gap-2.5">
          <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-foreground">Quick Verification Required</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              This is a one-time check to comply with regulations. Your data is encrypted and secure.
            </p>
          </div>
        </div>
      </div>

      {/* Verify Options */}
      <div className="flex flex-col gap-3 px-5">
        <SectionLabel>Verify Your Identity</SectionLabel>
        {verifyMethods.map((m) => {
          const Icon = m.icon
          const selected = method === m.id
          return (
            <button
              key={m.id}
              onClick={() => setMethod(m.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-3.5 rounded-lg bg-secondary transition-all text-left",
                selected
                  ? "ring-[1.5px] ring-primary"
                  : "ring-1 ring-border hover:ring-muted-foreground/50"
              )}
            >
              <Icon className="h-5 w-5 text-muted-foreground shrink-0" />
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-sm font-semibold text-foreground">{m.label}</span>
                <span className="text-[11px] text-muted-foreground">{m.sub}</span>
              </div>
              {selected && <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />}
            </button>
          )
        })}
      </div>

      <Divider />

      {/* What You Need */}
      <div className="flex flex-col gap-2.5 px-5 py-4">
        <SectionLabel>What You Need</SectionLabel>
        {[
          "Government-issued photo ID",
          "Clear selfie or live photo",
          "Proof of address (optional)",
        ].map((item) => (
          <div key={item} className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="text-sm text-muted-foreground">{item}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="flex flex-col gap-3 px-5 py-4 flex-1 justify-end">
        <button
          onClick={onContinue}
          className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
        >
          <Shield className="h-4 w-4" />
          Start Verification
        </button>
        <p className="text-[11px] text-[#555] text-center">
          Powered by Sumsub • GDPR Compliant
        </p>
      </div>
    </>
  )
}

// ── Step 4: Processing ───────────────────────────────────────────────
function ProcessingStep({
  onComplete,
  onClose,
}: {
  onComplete: () => void
  onClose: () => void
}) {
  return (
    <>
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="text-lg font-bold font-display">Processing</h2>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>
      <Divider />

      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-10">
        {/* Spinner */}
        <div className="h-[120px] w-[120px] flex items-center justify-center relative">
          <Loader2 className="h-16 w-16 text-primary animate-spin" />
        </div>

        <div className="text-center space-y-2">
          <h3 className="text-xl font-bold font-display">Processing Your Deposit</h3>
          <p className="text-sm text-muted-foreground">
            Your payment is being verified and processed. This usually takes less than a minute.
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-3 w-[340px]">
          {PROCESSING_STEPS.map((step) => (
            <div key={step.label} className="flex items-center gap-3">
              {step.done ? (
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              ) : step.active ? (
                <Loader2 className="h-5 w-5 text-primary animate-spin shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/40 shrink-0" />
              )}
              <span
                className={cn(
                  "text-sm",
                  step.done || step.active ? "text-foreground" : "text-muted-foreground/50"
                )}
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Divider />

      <div className="flex flex-col gap-3 px-5 py-4 items-center">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span>Estimated time: ~30 seconds</span>
        </div>
        <button
          onClick={onComplete}
          className="w-full h-11 rounded-lg ring-1 ring-border text-sm text-muted-foreground font-medium hover:text-foreground hover:ring-muted-foreground/50 transition-colors"
        >
          Cancel Transaction
        </button>
      </div>
    </>
  )
}

// ── Step 5: Success ──────────────────────────────────────────────────
function SuccessStep({
  amount,
  onClose,
  solanaAddress,
}: {
  amount: string
  onClose: () => void
  solanaAddress?: string
}) {
  const numAmount = parseFloat(amount) || 0
  const fee = 3.49
  const total = numAmount + fee
  const solRate = 140.95
  const solReceived = numAmount > 0 ? ((numAmount - fee - 0.01) / solRate).toFixed(3) : "0.000"

  return (
    <>
      <div className="flex items-center justify-between px-5 h-14">
        <h2 className="text-lg font-bold font-display">Deposit Complete</h2>
        <button
          onClick={onClose}
          className="h-8 w-8 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>
      <Divider />

      {/* Success Icon + Text */}
      <div className="flex flex-col items-center gap-5 px-10 py-10">
        <div className="h-[100px] w-[100px] rounded-full bg-success/10 flex items-center justify-center">
          <CheckCircle2 className="h-12 w-12 text-success" />
        </div>
        <h3 className="text-[22px] font-bold font-display">Deposit Successful!</h3>
        <p className="text-sm text-muted-foreground text-center">
          {solReceived} SOL has been added to your wallet
        </p>
      </div>

      {/* Transaction Details */}
      <div className="px-5">
        <div className="bg-secondary rounded-lg p-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Transaction ID</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-foreground">TX-8f3a...c2d1</span>
              <Copy className="h-3 w-3 text-muted-foreground cursor-pointer hover:text-foreground" />
            </div>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Amount Paid</span>
            <span className="font-mono font-medium">${total.toFixed(2)} USD</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">SOL Received</span>
            <span className="font-mono font-bold text-primary">{solReceived} SOL</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Payment Method</span>
            <span className="font-mono">Visa •••• 1234</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Network</span>
            <span className="font-mono">Solana</span>
          </div>
          <div className="h-px bg-border" />
          <div className="flex justify-between">
            <span className="text-muted-foreground">Wallet</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono">{solanaAddress ? `${solanaAddress.slice(0, 4)}...${solanaAddress.slice(-4)}` : '---'}</span>
              <Copy className="h-3 w-3 text-muted-foreground cursor-pointer hover:text-foreground" />
            </div>
          </div>
        </div>
      </div>

      <Divider />

      {/* CTAs */}
      <div className="flex flex-col gap-2 px-5 py-4 flex-1 justify-end items-center">
        <button
          onClick={onClose}
          className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
        >
          Start Trading
          <ArrowRight className="h-4 w-4" />
        </button>
        <button className="w-full h-10 rounded-lg text-sm text-muted-foreground font-medium flex items-center justify-center gap-1.5 hover:text-foreground transition-colors">
          <ExternalLink className="h-3.5 w-3.5" />
          View on Explorer
        </button>
        <p className="text-[11px] text-[#555]">
          Funds available immediately for trading
        </p>
      </div>
    </>
  )
}

// ── Step 6: Failed ───────────────────────────────────────────────────
function FailedStep({
  onRetry,
  onClose,
}: {
  onRetry: () => void
  onClose: () => void
}) {
  return (
    <>
      <div className="flex items-center justify-between px-5 h-14">
        <h2 className="text-lg font-bold font-display">Deposit Failed</h2>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>
      <Divider />

      {/* Error Icon + Text */}
      <div className="flex flex-col items-center gap-5 px-10 py-8">
        <div className="h-[100px] w-[100px] rounded-full bg-destructive/10 flex items-center justify-center">
          <XCircle className="h-12 w-12 text-destructive" />
        </div>
        <h3 className="text-[22px] font-bold font-display">Transaction Failed</h3>
        <p className="text-sm text-muted-foreground text-center leading-relaxed max-w-[340px]">
          Your payment could not be processed. No funds have been charged to your card.
        </p>
      </div>

      {/* Error Details */}
      <div className="px-5">
        <div className="bg-destructive/[0.04] ring-1 ring-destructive/20 rounded-lg p-3.5 space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
            <span className="text-sm font-bold text-foreground">Error Code: CARD_DECLINED</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your card issuer declined the transaction. This may be due to insufficient funds, card restrictions, or international transaction limits.
          </p>
        </div>
      </div>

      {/* Troubleshooting */}
      <div className="flex flex-col gap-3 px-5 py-4">
        <SectionLabel>Troubleshooting</SectionLabel>
        {TROUBLESHOOTING_TIPS.map((tip, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="text-xs text-muted-foreground/60 font-mono w-4 shrink-0">{i + 1}</span>
            <span className="text-sm text-muted-foreground">{tip}</span>
          </div>
        ))}
      </div>

      <Divider />

      {/* CTAs */}
      <div className="flex flex-col gap-2 px-5 py-4 flex-1 justify-end items-center">
        <button
          onClick={onRetry}
          className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
        >
          <ArrowRight className="h-4 w-4" />
          Try Again
        </button>
        <button
          onClick={onClose}
          className="w-full h-10 rounded-lg ring-1 ring-border text-sm text-muted-foreground font-medium hover:text-foreground hover:ring-muted-foreground/50 transition-colors"
        >
          Use Different Method
        </button>
        <p className="text-xs text-[#555]">
          Need help? Contact support@vezta.io
        </p>
      </div>
    </>
  )
}

// ── Main Modal ───────────────────────────────────────────────────────
export function FiatOnrampModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [step, setStep] = useState<FiatStep>("deposit")
  const [amount, setAmount] = useState("100")
  const [paymentMethod, setPaymentMethod] = useState("card")
  const { data: walletsData } = useGetSubWallets()

  function reset() {
    setStep("deposit")
    setAmount("100")
    setPaymentMethod("card")
  }

  function handleClose() {
    onOpenChange(false)
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose()
        else onOpenChange(v)
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-[480px] p-0 gap-0 overflow-hidden border-border bg-card max-h-[820px] flex flex-col">
        <VisuallyHidden.Root>
          <DialogTitle>Add Funds</DialogTitle>
        </VisuallyHidden.Root>
        {step === "deposit" && (
          <DepositStep
            amount={amount}
            setAmount={setAmount}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            onContinue={() => setStep(paymentMethod === "card" ? "card" : "kyc")}
            onClose={handleClose}
          />
        )}

        {step === "card" && (
          <CardStep
            amount={amount}
            onContinue={() => setStep("kyc")}
            onClose={handleClose}
          />
        )}

        {step === "kyc" && (
          <KycStep
            onContinue={() => setStep("processing")}
            onClose={handleClose}
          />
        )}

        {step === "processing" && (
          <ProcessingStep
            onComplete={() => setStep("success")}
            onClose={handleClose}
          />
        )}

        {step === "success" && (
          <SuccessStep amount={amount} onClose={handleClose} solanaAddress={walletsData?.solana?.address} />
        )}

        {step === "failed" && (
          <FailedStep
            onRetry={() => setStep("deposit")}
            onClose={handleClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
