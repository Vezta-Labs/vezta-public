"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { SearchOverlay } from "./search-overlay"
import { NotificationDropdown } from "./notification-dropdown"
import { EmailVerificationModal } from "./email-verification"
import { FiatOnrampModal } from "./fiat-onramp"
import { CryptoDepositModal } from "./crypto-deposit"
import { WithdrawModal } from "./withdraw-modal"
import { TransactionConfirmModal } from "./transaction-confirm"
import { TraderProfileModal } from "./trader-profile-modal"
import { PriceAlertModal } from "./price-alert-modal"
import { ClaimWinningsModal } from "./claim-winnings-modal"
import { BatchOrderModal } from "./batch-order-modal"
import { CounterTradeModal } from "./counter-trade-modal"
import { KycFlowModal } from "./kyc-flow"
import {
  Search,
  Bell,
  Mail,
  CreditCard,
  Wallet,
  ArrowUpRight,
  ReceiptText,
  User,
  BellRing,
  Trophy,
  Share2,
  Layers,
  Target,
  ShieldCheck,
} from "lucide-react"

export function OverlayDemos() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [emailOpen, setEmailOpen] = useState(false)
  const [fiatOpen, setFiatOpen] = useState(false)
  const [cryptoOpen, setCryptoOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [txConfirmOpen, setTxConfirmOpen] = useState(false)
  const [traderOpen, setTraderOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const [claimOpen, setClaimOpen] = useState(false)
  const [batchOpen, setBatchOpen] = useState(false)
  const [counterOpen, setCounterOpen] = useState(false)
  const [kycOpen, setKycOpen] = useState(false)

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
        Overlay / Modal Demos
      </h3>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setSearchOpen(true)}
        >
          <Search className="h-3.5 w-3.5" />
          Search
        </Button>

        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={() => setNotifOpen(!notifOpen)}
          >
            <Bell className="h-3.5 w-3.5" />
            Notifications
          </Button>
          <NotificationDropdown
            open={notifOpen}
            onClose={() => setNotifOpen(false)}
          />
        </div>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setEmailOpen(true)}
        >
          <Mail className="h-3.5 w-3.5" />
          Email Verify
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setFiatOpen(true)}
        >
          <CreditCard className="h-3.5 w-3.5" />
          Fiat Deposit
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setCryptoOpen(true)}
        >
          <Wallet className="h-3.5 w-3.5" />
          Crypto Deposit
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setWithdrawOpen(true)}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
          Withdraw
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setTxConfirmOpen(true)}
        >
          <ReceiptText className="h-3.5 w-3.5" />
          Tx Confirm
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setTraderOpen(true)}
        >
          <User className="h-3.5 w-3.5" />
          Trader Profile
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setAlertOpen(true)}
        >
          <BellRing className="h-3.5 w-3.5" />
          Price Alert
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setClaimOpen(true)}
        >
          <Trophy className="h-3.5 w-3.5" />
          Claim Winnings
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setBatchOpen(true)}
        >
          <Layers className="h-3.5 w-3.5" />
          Batch Order
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setCounterOpen(true)}
        >
          <Target className="h-3.5 w-3.5" />
          Counter Trade
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => setKycOpen(true)}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          KYC Flow
        </Button>

      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <EmailVerificationModal open={emailOpen} onOpenChange={setEmailOpen} />
      <FiatOnrampModal open={fiatOpen} onOpenChange={setFiatOpen} />
      <CryptoDepositModal open={cryptoOpen} onOpenChange={setCryptoOpen} />
      <WithdrawModal open={withdrawOpen} onOpenChange={setWithdrawOpen} />
      <TransactionConfirmModal
        open={txConfirmOpen}
        onOpenChange={setTxConfirmOpen}
      />
      <TraderProfileModal open={traderOpen} onOpenChange={setTraderOpen} />
      <PriceAlertModal open={alertOpen} onOpenChange={setAlertOpen} />
      <ClaimWinningsModal open={claimOpen} onOpenChange={setClaimOpen} position={{
        id: 'demo', marketId: 'demo', marketTitle: 'Will Trump win the 2028 Presidential Election?',
        side: 'yes', shares: 2400, entryPrice: 0.382, resolution: 'yes', payout: 2400,
        realizedPnl: 1483.2, realizedPnlPercent: 161.8, source: 'polymarket', chain: 'polygon',
        resolvedAt: '2026-03-08T00:00:00Z', claimed: false,
      }} />
      <BatchOrderModal open={batchOpen} onOpenChange={setBatchOpen} />
      <CounterTradeModal open={counterOpen} onOpenChange={setCounterOpen} />
      <KycFlowModal open={kycOpen} onOpenChange={setKycOpen} />
    </div>
  )
}
