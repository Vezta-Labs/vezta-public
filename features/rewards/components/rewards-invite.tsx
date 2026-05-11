"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Copy, ExternalLink, Edit3 } from "lucide-react"
import { toast } from "@/lib/toast"
import { formatUsd, shortenAddress, timeAgo, cn } from "@/lib/utils"
import { CustomCodeModal } from "./custom-code-modal"
import { ReferralTree } from "./referral-tree"
import { buildReferralLink } from "@/lib/referral"
import type { RewardsData, ReferralUser, ReferralRates, ReferralTree as ReferralTreeType } from "@/lib/types"

interface RewardsInviteProps {
  data: RewardsData
  referralUsers: ReferralUser[]
  referralRates?: ReferralRates
  customCode?: string | null
  referralTree?: ReferralTreeType
  onCustomCodeUpdated?: () => void
}

export function RewardsInvite({
  data,
  referralUsers,
  referralRates,
  customCode,
  referralTree,
  onCustomCodeUpdated,
}: RewardsInviteProps) {
  const [codeModalOpen, setCodeModalOpen] = useState(false)
  const rates = referralRates ?? data.referralRates
  const displayReferralCode = data.referralCode
  const referralLink = buildReferralLink(displayReferralCode)

  return (
    <div className="space-y-8">
      {/* Referral code */}
      <div className="p-6 bg-card border border-border rounded-sm space-y-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground mb-1">
            Your Referral Code
          </p>
          <span className="block text-3xl font-bold font-mono tracking-widest truncate">
            {displayReferralCode}
          </span>
          <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3">
            <Button
              variant="outline"
              size="sm"
              className="gap-1 shrink-0"
              onClick={() => {
                navigator.clipboard.writeText(displayReferralCode)
                toast.success("Code copied")
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1 shrink-0"
              onClick={() => {
                navigator.clipboard.writeText(referralLink)
                toast.success("Referral link copied")
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Share
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1 shrink-0"
              onClick={() => setCodeModalOpen(true)}
            >
              <Edit3 className="h-3.5 w-3.5" />
              {customCode ? "Change" : "Set Code"}
            </Button>
          </div>
        </div>

        {/* Rate breakdown */}
        {rates && (
          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground mb-2">Commission Rates</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "L1 (Direct)", rate: rates.layer1 },
                { label: "L2 (Indirect)", rate: rates.layer2 },
                { label: "L3 (3rd Degree)", rate: rates.layer3 },
              ].map((item) => (
                <div key={item.label} className="text-center p-2 bg-secondary rounded-sm">
                  <p className="text-[10px] text-muted-foreground">{item.label}</p>
                  <p className="text-sm font-bold font-mono text-primary">
                    {(item.rate * 100).toFixed(0)}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Referral earnings */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 bg-card border border-border rounded-sm text-center">
          <p className="text-xs text-muted-foreground">Total Earned</p>
          <p className="text-lg font-bold font-mono mt-1">
            {formatUsd(data.referralEarnings)}
          </p>
        </div>
        <div className="p-4 bg-card border border-border rounded-sm text-center">
          <p className="text-xs text-muted-foreground">Total Referred</p>
          <p className="text-lg font-bold font-mono mt-1">{data.referralCount}</p>
        </div>
        <div className="p-4 bg-card border border-border rounded-sm text-center">
          <p className="text-xs text-muted-foreground">Active</p>
          <p className="text-lg font-bold font-mono mt-1">
            {referralUsers.filter((u) => u.status === "active").length}
          </p>
        </div>
      </div>

      {/* Referral List + Tree tabs */}
      <Tabs defaultValue="list" className="w-full">
        <TabsList variant="line" className="w-full justify-start border-b border-border h-10 bg-transparent p-0 gap-6">
          <TabsTrigger value="list" className="px-0 h-full data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none text-xs font-bold uppercase tracking-widest">
            Referral List
          </TabsTrigger>
          <TabsTrigger value="tree" className="px-0 h-full data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none text-xs font-bold uppercase tracking-widest">
            Referral Tree
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="pt-4">
          <div className="bg-card border border-border rounded-sm overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-5 gap-4 px-4 py-2 text-xs text-muted-foreground font-medium border-b border-border">
              <span>Address</span>
              <span>Layer</span>
              <span>Joined</span>
              <span className="text-right">Volume</span>
              <span className="text-right">Fees Generated</span>
            </div>
            {referralUsers.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                No referrals yet.
              </div>
            ) : (
              referralUsers.map((user) => (
                <div
                  key={user.address}
                  className="grid grid-cols-5 gap-4 px-4 py-3 text-sm border-b border-border last:border-0 hover:bg-secondary/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs">
                      {user.displayName || shortenAddress(user.address)}
                    </span>
                    {user.status && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[9px] px-1 py-0 border",
                          user.status === "active"
                            ? "bg-success/10 text-success border-success/20"
                            : "bg-muted text-muted-foreground border-border"
                        )}
                      >
                        {user.status}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs">
                    {user.layer ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] px-1.5 py-0 border",
                          user.layer === 1
                            ? "bg-primary/10 text-primary border-primary/20"
                            : user.layer === 2
                              ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                              : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                        )}
                      >
                        L{user.layer}
                      </Badge>
                    ) : (
                      "-"
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(user.joinedAt)}
                  </span>
                  <span className="text-right font-mono text-xs">
                    {formatUsd(user.volume)}
                  </span>
                  <span className="text-right font-mono text-xs text-primary">
                    {formatUsd(user.feesGenerated)}
                  </span>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="tree" className="pt-4">
          <div className="bg-card border border-border rounded-sm overflow-hidden">
            {referralTree ? (
              <ReferralTree tree={referralTree} />
            ) : (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                Referral tree will be available once the API is connected.
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <CustomCodeModal
        open={codeModalOpen}
        onOpenChange={setCodeModalOpen}
        currentCode={customCode ?? null}
        onUpdated={onCustomCodeUpdated}
      />
    </div>
  )
}
