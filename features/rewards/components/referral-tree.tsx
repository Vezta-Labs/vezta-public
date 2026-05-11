"use client"

import { useState } from "react"
import { ChevronRight, ChevronDown } from "lucide-react"
import { cn, formatUsd, shortenAddress } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import type { ReferralTreeL1Node, ReferralTreeL2Node, ReferralTreeNode } from "@/lib/types"

interface ReferralTreeProps {
  tree: { layer1: ReferralTreeL1Node[] }
}

export function ReferralTree({ tree }: ReferralTreeProps) {
  if (tree.layer1.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        No referrals yet. Share your invite code to start building your tree.
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {tree.layer1.map((node) => (
        <L1Node key={node.address} node={node} />
      ))}
    </div>
  )
}

function L1Node({ node }: { node: ReferralTreeL1Node }) {
  const [expanded, setExpanded] = useState(false)
  const hasChildren = node.layer2.length > 0

  return (
    <div>
      <TreeRow
        node={node}
        layer={1}
        expanded={expanded}
        hasChildren={hasChildren}
        onToggle={() => setExpanded(!expanded)}
        indent={0}
      />
      {expanded && hasChildren && (
        <div>
          {node.layer2.map((l2) => (
            <L2Node key={l2.address} node={l2} />
          ))}
        </div>
      )}
    </div>
  )
}

function L2Node({ node }: { node: ReferralTreeL2Node }) {
  const [expanded, setExpanded] = useState(false)
  const hasChildren = node.layer3.length > 0

  return (
    <div>
      <TreeRow
        node={node}
        layer={2}
        expanded={expanded}
        hasChildren={hasChildren}
        onToggle={() => setExpanded(!expanded)}
        indent={1}
      />
      {expanded && hasChildren && (
        <div>
          {node.layer3.map((l3) => (
            <TreeRow key={l3.address} node={l3} layer={3} indent={2} />
          ))}
        </div>
      )}
    </div>
  )
}

function TreeRow({
  node,
  layer,
  expanded,
  hasChildren,
  onToggle,
  indent,
}: {
  node: ReferralTreeNode
  layer: number
  expanded?: boolean
  hasChildren?: boolean
  onToggle?: () => void
  indent: number
}) {
  const layerColors: Record<number, string> = {
    1: "bg-primary/10 text-primary border-primary/20",
    2: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    3: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  }

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 hover:bg-secondary/50 rounded-sm cursor-default",
        hasChildren && "cursor-pointer"
      )}
      style={{ paddingLeft: `${12 + indent * 24}px` }}
      onClick={() => hasChildren && onToggle?.()}
    >
      <div className="w-4 flex items-center justify-center">
        {hasChildren ? (
          expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          )
        ) : (
          <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <span className="text-sm font-mono truncate">
          {node.displayName || shortenAddress(node.address)}
        </span>
      </div>

      <Badge
        variant="outline"
        className={cn("text-[10px] font-semibold border px-1.5 py-0", layerColors[layer])}
      >
        L{layer}
      </Badge>

      <Badge
        variant="outline"
        className={cn(
          "text-[10px] px-1.5 py-0 border",
          node.status === "active"
            ? "bg-success/10 text-success border-success/20"
            : "bg-muted text-muted-foreground border-border"
        )}
      >
        {node.status}
      </Badge>

      <span className="text-xs font-mono text-muted-foreground w-20 text-right">
        {formatUsd(parseFloat(node.volume))}
      </span>

      <span className="text-xs font-mono text-primary w-16 text-right">
        {formatUsd(parseFloat(node.feesEarned))}
      </span>
    </div>
  )
}
