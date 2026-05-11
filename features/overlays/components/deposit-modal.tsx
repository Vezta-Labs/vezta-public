"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { VisuallyHidden } from "radix-ui"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"
import { WagmiProvider } from "wagmi"
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query"
import { depositWagmiConfig } from "@/lib/lifi/config"
import { useLiFiDeposit, type TokenWithBalance } from "@/hooks/use-lifi-deposit"
import type { Venue } from "@/lib/lifi/constants"
import { VENUE_CONFIG } from "@/lib/lifi/constants"
import { VenueStep } from "./deposit-steps/venue-step"
import { ConnectWalletStep } from "./deposit-steps/connect-wallet-step"
import { ChooseTokenStep } from "./deposit-steps/choose-token-step"
import { ExecuteStep } from "./deposit-steps/execute-step"

// Separate QueryClient for wagmi — isolated from the app's main QueryClient
const wagmiQueryClient = new QueryClient()

type DepositStep = "select-venue" | "connect-wallet" | "choose-token" | "execute"

const STEP_ORDER: DepositStep[] = ["select-venue", "connect-wallet", "choose-token", "execute"]

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 24 : -24,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -24 : 24,
    opacity: 0,
  }),
}

export function DepositModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  // Capture the app's QueryClient BEFORE the nested wagmi QueryClientProvider
  const appQueryClient = useQueryClient()
  return (
    <WagmiProvider config={depositWagmiConfig}>
      <QueryClientProvider client={wagmiQueryClient}>
        <DepositModalInner open={open} onOpenChange={onOpenChange} appQueryClient={appQueryClient} />
      </QueryClientProvider>
    </WagmiProvider>
  )
}

function DepositModalInner({
  open,
  onOpenChange,
  appQueryClient,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  appQueryClient: QueryClient
}) {
  const [step, setStep] = useState<DepositStep>("select-venue")
  const [direction, setDirection] = useState(1)
  const [venue, setVenue] = useState<Venue>("polymarket")

  const { data: walletsData, isLoading: walletsLoading } = useGetSubWallets()

  const wallets = walletsData
  const subWallet = venue === "polymarket" ? wallets?.polygon : wallets?.solana
  const balance = subWallet?.balance?.usdc ?? "0.00"

  // Read the Solana sub-wallet's current SOL balance so the deposit hook can
  // compute the top-up needed to reach SOL_TRADING_THRESHOLD (~0.005 SOL ≈ $0.40
  // for ATA rent + ongoing trade-fee txs). Same-chain Solana SPL deposits attach
  // a SystemProgram.transfer sidecar; cross-chain bridges deliver native SOL and
  // the backend rebalance job swaps most of it back to USDC post-arrival.
  // Backend exposes `solBalance` directly; fall back to `balance.sol` for older
  // clients.
  const subWalletSolRaw =
    (wallets?.solana as { solBalance?: string } | undefined)?.solBalance ??
    wallets?.solana?.balance?.sol ??
    "0"
  const parsedSubWalletSol = parseFloat(subWalletSolRaw)
  const subWalletSolBalance = Number.isFinite(parsedSubWalletSol) ? parsedSubWalletSol : 0

  const lifi = useLiFiDeposit(appQueryClient, subWalletSolBalance)

  const goTo = useCallback((next: DepositStep) => {
    const currentIdx = STEP_ORDER.indexOf(step)
    const nextIdx = STEP_ORDER.indexOf(next)
    setDirection(nextIdx > currentIdx ? 1 : -1)
    setStep(next)
  }, [step])

  function reset() {
    setStep("select-venue")
    setVenue("polymarket")
    setDirection(1)
    lifi.reset()
  }

  function handleClose() {
    // Warn if execution is in progress
    if (lifi.flowState === "executing" || lifi.flowState === "confirming") {
      // Don't close during active execution
      return
    }
    onOpenChange(false)
    // Delay reset to allow close animation
    setTimeout(reset, 200)
  }

  // Auto-fetch balances once when entering choose-token step
  const hasFetchedBalances = useRef(false)
  useEffect(() => {
    if (step === "choose-token" && lifi.connectedWallet && !hasFetchedBalances.current) {
      hasFetchedBalances.current = true
      lifi.fetchBalances()
    }
    // Reset flag when leaving choose-token step
    if (step !== "choose-token") {
      hasFetchedBalances.current = false
    }
  }, [step, lifi.connectedWallet, lifi.fetchBalances])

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
        className="sm:max-w-[460px] p-0 gap-0 overflow-hidden border-border bg-card rounded-xl"
      >
        <VisuallyHidden.Root>
          <DialogTitle>Deposit Funds</DialogTitle>
        </VisuallyHidden.Root>

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          {step === "select-venue" && (
            <motion.div
              key="select-venue"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
              <VenueStep
                venue={venue}
                setVenue={setVenue}
                balance={balance}
                walletsLoading={walletsLoading}
                onContinue={() => goTo("connect-wallet")}
                onClose={handleClose}
              />
            </motion.div>
          )}

          {step === "connect-wallet" && (
            <motion.div
              key="connect-wallet"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
              <ConnectWalletStep
                venue={venue}
                onWalletConnected={() => goTo("choose-token")}
                onBack={() => goTo("select-venue")}
                onClose={handleClose}
                connectEVM={lifi.connectEVM}
                connectSolana={lifi.connectSolana}
                reconnectSaved={lifi.reconnectSaved}
                isConnecting={lifi.flowState === "connecting"}
                error={lifi.error}
                savedWallet={lifi.getSavedWallet()}
                onDisconnectSaved={() => {
                  lifi.clearSavedWallet()
                  lifi.disconnectWallet()
                }}
              />
            </motion.div>
          )}

          {step === "choose-token" && (
            <motion.div
              key="choose-token"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
              <ChooseTokenStep
                tokens={lifi.tokens}
                isLoading={lifi.flowState === "fetching-balances"}
                error={lifi.flowState === "failed" ? lifi.error : null}
                connectedWallet={lifi.connectedWallet}
                onSelectToken={(token: TokenWithBalance) => {
                  lifi.setSelectedToken(token)
                  goTo("execute")
                }}
                onRetry={lifi.fetchBalances}
                onBack={() => {
                  lifi.disconnectWallet()
                  goTo("connect-wallet")
                }}
                onClose={handleClose}
              />
            </motion.div>
          )}

          {step === "execute" && (
            <motion.div
              key="execute"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
              <ExecuteStep
                venue={venue}
                selectedToken={lifi.selectedToken}
                connectedWallet={lifi.connectedWallet}
                subWalletAddress={subWallet?.depositAddress || subWallet?.address || ""}
                flowState={lifi.flowState}
                error={lifi.error}
                executionProgress={lifi.executionProgress}
                onFetchQuote={lifi.fetchQuote}
                onExecute={lifi.execute}
                onBack={() => goTo("choose-token")}
                onClose={handleClose}
                quote={lifi.quote}
                quoteBreakdown={lifi.quoteBreakdown}
                onCancelQuote={lifi.cancelQuote}
                isDirectTransfer={lifi.isDirectTransfer}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}
