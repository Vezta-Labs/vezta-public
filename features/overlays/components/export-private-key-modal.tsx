"use client"

import { useState, useCallback, useEffect } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { Check, Copy, ShieldAlert, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { VisuallyHidden } from "radix-ui"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"
import { useExportSubWalletPrivateKey } from "@/lib/api/gen/hooks/walletController/useExportSubWalletPrivateKey"
import type { ExportPrivateKeyResponseDto } from "@/lib/api/gen/models/ExportPrivateKeyResponseDto"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import { ApiClientError } from "@/lib/api/client"

type Chain = "polygon" | "solana"
type Step = "select" | "acknowledge" | "reveal"

interface ExportPrivateKeyModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ExportPrivateKeyModal({ open, onOpenChange }: ExportPrivateKeyModalProps) {
  const [step, setStep] = useState<Step>("select")
  const [chain, setChain] = useState<Chain>("polygon")
  const [revealed, setRevealed] = useState<ExportPrivateKeyResponseDto | null>(null)
  const [keyVisible, setKeyVisible] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data: walletsData } = useGetSubWallets()
  const { mutateAsync: exportKey, isPending } = useExportSubWalletPrivateKey()

  const polygon = walletsData?.polygon
  const solana = walletsData?.solana
  const selectedWallet = chain === "polygon" ? polygon : solana
  const selectedAddress = selectedWallet?.address ?? ""

  const reset = useCallback(() => {
    setStep("select")
    setChain("polygon")
    setRevealed(null)
    setKeyVisible(false)
    setAcknowledged(false)
    setCopied(false)
    setError(null)
  }, [])

  function handleClose() {
    onOpenChange(false)
    setTimeout(reset, 200)
  }

  // Auto-hide the copied checkmark
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  function handleAdvanceToAcknowledge() {
    setError(null)
    setStep("acknowledge")
  }

  async function handleReveal() {
    setError(null)
    try {
      const result = await exportKey({ chain })
      setRevealed(result)
      setStep("reveal")
      setKeyVisible(false)
    } catch (e) {
      const msg =
        e instanceof ApiClientError
          ? e.code === "RATE_LIMIT_EXCEEDED" || (e as { status?: number }).status === 429
            ? "Too many export attempts. Please wait a few minutes and try again."
            : e.message
          : "Failed to export private key. Please try again."
      setError(msg)
      toast.error(msg)
    }
  }

  function handleCopy() {
    if (!revealed) return
    navigator.clipboard.writeText(revealed.privateKey)
    setCopied(true)
    toast.success("Private key copied to clipboard")
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose()
        else onOpenChange(v)
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[720px] p-0 gap-0 overflow-hidden border-border bg-card rounded-xl"
      >
        <VisuallyHidden.Root>
          <DialogTitle>Export Wallet</DialogTitle>
        </VisuallyHidden.Root>

        <AnimatePresence mode="wait" initial={false}>
          {step === "select" && (
            <motion.div
              key="select"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <SelectStep
                chain={chain}
                setChain={setChain}
                polygonAddress={polygon?.address}
                solanaAddress={solana?.address}
                selectedAddress={selectedAddress}
                onContinue={handleAdvanceToAcknowledge}
                onClose={handleClose}
              />
            </motion.div>
          )}
          {step === "acknowledge" && (
            <motion.div
              key="acknowledge"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <AcknowledgeStep
                acknowledged={acknowledged}
                setAcknowledged={setAcknowledged}
                error={error}
                isPending={isPending}
                onBack={() => {
                  setError(null)
                  setStep("select")
                }}
                onContinue={handleReveal}
                onClose={handleClose}
              />
            </motion.div>
          )}
          {step === "reveal" && (
            <motion.div
              key="reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <RevealStep
                revealed={revealed}
                keyVisible={keyVisible}
                setKeyVisible={setKeyVisible}
                copied={copied}
                onCopy={handleCopy}
                onDone={handleClose}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}

// ─── Step 1: Select chain ───────────────────────────────

function SelectStep({
  chain,
  setChain,
  polygonAddress,
  solanaAddress,
  selectedAddress,
  onContinue,
  onClose,
}: {
  chain: Chain
  setChain: (c: Chain) => void
  polygonAddress?: string
  solanaAddress?: string
  selectedAddress: string
  onContinue: () => void
  onClose: () => void
}) {
  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between px-6 pt-5 pb-4">
        <h2 className="text-lg font-bold font-display">Export Wallet</h2>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors shrink-0"
          aria-label="Close"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="h-px bg-border" />

      <div className="px-6 py-5 space-y-5">
        {/* Warning */}
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex gap-2.5">
          <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-foreground/90 leading-relaxed">
            This reveals your private key. Anyone with access has full control over your wallet and all funds.{" "}
            <span className="font-bold text-destructive">Never share it with anyone.</span>
          </p>
        </div>

        {/* Network picker */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Select Network
          </p>
          <div className="grid grid-cols-2 gap-2">
            <NetworkCard
              selected={chain === "polygon"}
              onClick={() => setChain("polygon")}
              label="EVM"
              address={polygonAddress}
              icons={
                <>
                  <NetworkIcon src="/polygon/logo.svg" alt="Polygon" />
                  <NetworkIcon src="/polymarket/logos/icon-blue.svg" alt="Polymarket" />
                </>
              }
            />
            <NetworkCard
              selected={chain === "solana"}
              onClick={() => setChain("solana")}
              label="Solana"
              address={solanaAddress}
              icons={
                <NetworkIcon src="/kalshi/Kalshi_idTPyBVKS1_0.svg" bg="#00D26A" alt="Kalshi" />
              }
            />
          </div>
        </div>

        {/* Wallet Address */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Wallet Address
          </p>
          <div className="rounded-lg border border-border bg-secondary px-3 py-2.5">
            <code className="text-xs font-mono text-foreground break-all">
              {selectedAddress || "—"}
            </code>
          </div>
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Footer */}
      <div className="flex items-center justify-end gap-2 px-6 py-4">
        <button
          onClick={onClose}
          className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onContinue}
          disabled={!selectedAddress}
          className="h-9 px-4 rounded-md bg-destructive text-destructive-foreground font-bold text-sm hover:bg-destructive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Reveal Private Key
        </button>
      </div>
    </div>
  )
}

function NetworkCard({
  selected,
  onClick,
  label,
  address,
  icons,
}: {
  selected: boolean
  onClick: () => void
  label: string
  address?: string
  icons: React.ReactNode
}) {
  const truncated = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : ""
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative rounded-lg border bg-secondary p-3 text-left transition-colors",
        selected
          ? "border-destructive ring-1 ring-destructive/60 bg-destructive/5"
          : "border-border hover:border-muted-foreground/40",
      )}
    >
      <div className="flex items-center gap-1.5 mb-2">{icons}</div>
      <p
        className={cn(
          "text-sm font-bold",
          selected ? "text-destructive" : "text-foreground",
        )}
      >
        {label}
      </p>
      {truncated && (
        <p className="text-[11px] font-mono text-muted-foreground mt-0.5">{truncated}</p>
      )}
      {selected && (
        <div className="absolute top-2 right-2 h-4 w-4 rounded-full bg-destructive flex items-center justify-center">
          <Check className="h-2.5 w-2.5 text-destructive-foreground" strokeWidth={3} />
        </div>
      )}
    </button>
  )
}

/**
 * Renders a network logo at 24px. When `bg` is provided we paint a colored
 * rounded square behind the image (used for transparent-background logos like
 * Kalshi's wordmark). Logos that already have a built-in colored bg (Polygon,
 * Polymarket) should pass `bg={undefined}` so they aren't double-stacked on
 * a redundant tile.
 */
function NetworkIcon({ src, bg, alt }: { src: string; bg?: string; alt: string }) {
  if (!bg) {
    return (
      <Image
        src={src}
        alt={alt}
        width={24}
        height={24}
        className="h-6 w-6 shrink-0 rounded-md object-contain"
      />
    )
  }
  return (
    <div
      className="h-6 w-6 rounded-md flex items-center justify-center overflow-hidden shrink-0"
      style={{ backgroundColor: bg }}
    >
      <Image src={src} alt={alt} width={16} height={16} className="object-contain" />
    </div>
  )
}

// ─── Step 2: Acknowledge ─────────────────────────────────

function AcknowledgeStep({
  acknowledged,
  setAcknowledged,
  error,
  isPending,
  onBack,
  onContinue,
  onClose,
}: {
  acknowledged: boolean
  setAcknowledged: (v: boolean) => void
  error: string | null
  isPending: boolean
  onBack: () => void
  onContinue: () => void
  onClose: () => void
}) {
  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between px-6 pt-5 pb-4">
        <h2 className="text-lg font-bold font-display">Before You Continue</h2>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors shrink-0"
          aria-label="Close"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="h-px bg-border" />

      <div className="px-6 py-5 space-y-4">
        {/* Warning */}
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex gap-2.5">
          <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-foreground/90 leading-relaxed">
            <span className="font-bold text-destructive">Never share this key.</span>{" "}
            Vezta support will <span className="font-semibold">never</span> ask for it. Treat it
            like a password — anyone who has it can move your funds.
          </p>
        </div>

        {/* Tips */}
        <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-1.5">
          <p className="text-[11px] font-semibold text-foreground">Keep it safe:</p>
          <ul className="text-[11px] text-muted-foreground space-y-1 list-disc list-inside leading-relaxed">
            <li>Store it offline (password manager, hardware wallet, or paper).</li>
            <li>Never paste it into a website, chat, or email.</li>
            <li>Anyone with this key controls the funds in this sub-wallet.</li>
          </ul>
        </div>

        {/* Acknowledgement */}
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-border bg-secondary accent-destructive cursor-pointer"
          />
          <span className="text-[11px] text-muted-foreground leading-relaxed">
            I understand that anyone with this key can access my funds, and I will not share it.
          </span>
        </label>

        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <div className="h-px bg-border" />

      {/* Footer */}
      <div className="flex items-center justify-end gap-2 px-6 py-4">
        <button
          onClick={onBack}
          disabled={isPending}
          className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Back
        </button>
        <button
          onClick={onContinue}
          disabled={!acknowledged || isPending}
          className="h-9 px-4 rounded-md bg-destructive text-destructive-foreground font-bold text-sm hover:bg-destructive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? "Revealing…" : "Continue"}
        </button>
      </div>
    </div>
  )
}

// ─── Step 3: Reveal private key ──────────────────────────

function RevealStep({
  revealed,
  keyVisible,
  setKeyVisible,
  copied,
  onCopy,
  onDone,
}: {
  revealed: ExportPrivateKeyResponseDto | null
  keyVisible: boolean
  setKeyVisible: (v: boolean) => void
  copied: boolean
  onCopy: () => void
  onDone: () => void
}) {
  if (!revealed) return null

  const chainLabel = revealed.chain === "polygon" ? "EVM (Polygon)" : "Solana"
  const formatLabel = revealed.format === "hex" ? "Hex (0x-prefixed)" : "Base58"

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between px-6 pt-5 pb-4">
        <div>
          <h2 className="text-lg font-bold font-display">Your Private Key</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {chainLabel} · {formatLabel}
          </p>
        </div>
        <button
          onClick={onDone}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors shrink-0"
          aria-label="Close"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="h-px bg-border" />

      <div className="px-6 py-5 space-y-4">
        {/* Top warning */}
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex gap-2.5">
          <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <div className="text-xs text-foreground/90 leading-relaxed space-y-1">
            <p>
              <span className="font-bold text-destructive">Never share this key.</span>{" "}
              Vezta support will <span className="font-semibold">never</span> ask for it. Treat it
              like a password — anyone who has it can move your funds.
            </p>
          </div>
        </div>

        {/* Key display */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Private Key
            </p>
            <p className="text-[11px] text-muted-foreground">
              Hover to see the private key
            </p>
          </div>
          <div
            onMouseEnter={() => setKeyVisible(true)}
            onMouseLeave={() => setKeyVisible(false)}
            onFocus={() => setKeyVisible(true)}
            onBlur={() => setKeyVisible(false)}
            tabIndex={0}
            className="rounded-lg border border-border bg-secondary px-3 py-3 outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-default"
          >
            <code
              className={cn(
                "block text-xs font-mono break-all leading-relaxed select-all transition-[filter,color]",
                keyVisible ? "text-foreground" : "text-muted-foreground/40 blur-sm select-none",
              )}
            >
              {keyVisible ? revealed.privateKey : revealed.privateKey.replace(/./g, "•")}
            </code>
          </div>
          <button
            onClick={onCopy}
            className="w-full h-9 rounded-md border border-border bg-secondary hover:bg-secondary/70 transition-colors flex items-center justify-center gap-2 text-xs font-medium text-foreground"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy to Clipboard
              </>
            )}
          </button>
        </div>
      </div>

      <div className="h-px bg-border" />

      <div className="flex items-center justify-end gap-2 px-6 py-4">
        <button
          onClick={onDone}
          className="h-9 px-5 rounded-md bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  )
}
