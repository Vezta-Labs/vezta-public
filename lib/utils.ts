import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Format side label: "yes"/"no" → "Yes"/"No" for standard markets, "Up"/"Down" for short-duration */
export function formatSide(side: string, isShortDuration: boolean): string {
  if (isShortDuration) {
    return side === "yes" ? "Up" : "Down"
  }
  return side === "yes" ? "Yes" : "No"
}

export function formatUsd(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(1)}K`
  }
  if (value >= 1) {
    return `$${value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  })}`
}

export function formatUsdExact(value: number): string {
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatUsdCompact(value: number): string {
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatPercent(value: number | undefined | null): string {
  if (value == null) return '0.0%'
  return `${value >= 0 ? '+' : ''}${(value * 100).toFixed(1)}%`
}

export function formatPnlPercent(value: number | undefined | null): string {
  if (value == null) return '0.0%'
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`
}

export function formatPrice(value: number): string {
  const cents = value * 100;
  // For sub-cent prices (< 1\u00A2), show 2 decimals so small moves are visible
  // (0.43\u00A2 vs 0.35\u00A2), instead of both rounding to "0.4\u00A2".
  if (cents < 1) return `${cents.toFixed(2)}\u00A2`;
  return `${cents.toFixed(1)}\u00A2`;
}

export function shortenAddress(address: string): string {
  return `${address.slice(0, 4)}.....${address.slice(-4)}`
}

export function isValidEthAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address)
}

/**
 * Validates a Solana address: base58 (no 0/O/I/l), 32–44 chars.
 * Solana public keys are 32 bytes; base58 encoding lands them between 32 and 44 chars.
 */
export function isValidSolanaAddress(address: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)
}

/**
 * Returns true if the address is either a valid EVM (0x...) or Solana (base58) address.
 */
export function isValidWalletAddress(address: string): boolean {
  const trimmed = address.trim()
  return isValidEthAddress(trimmed) || isValidSolanaAddress(trimmed)
}

export function timeAgo(dateString: string): string {
  if (!dateString) return '—'
  const now = new Date()
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return '—'
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (seconds < 0) return '0s ago'
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

export function getChainDisplayName(source: 'polymarket' | 'kalshi' | 'dflow'): string {
  return source === 'polymarket' ? 'Polygon' : 'Solana'
}

export type ChainId = 'polygon' | 'solana' | 'ethereum' | 'arbitrum' | 'optimism' | 'base' | 'avalanche' | 'bnb' | 'linea' | 'zksync' | 'scroll'

const EXPLORER_TX_BASES: Record<string, string> = {
  polygon: 'https://polygonscan.com/tx/',
  solana: 'https://explorer.solana.com/tx/',
  ethereum: 'https://etherscan.io/tx/',
  arbitrum: 'https://arbiscan.io/tx/',
  optimism: 'https://optimistic.etherscan.io/tx/',
  base: 'https://basescan.org/tx/',
  avalanche: 'https://snowtrace.io/tx/',
  bnb: 'https://bscscan.com/tx/',
  linea: 'https://lineascan.build/tx/',
  zksync: 'https://explorer.zksync.io/tx/',
  scroll: 'https://scrollscan.com/tx/',
}

const EXPLORER_ACCOUNT_BASES: Record<string, string> = {
  polygon: 'https://polygonscan.com/address/',
  solana: 'https://explorer.solana.com/address/',
  ethereum: 'https://etherscan.io/address/',
  arbitrum: 'https://arbiscan.io/address/',
  optimism: 'https://optimistic.etherscan.io/address/',
  base: 'https://basescan.org/address/',
  avalanche: 'https://snowtrace.io/address/',
  bnb: 'https://bscscan.com/address/',
  linea: 'https://lineascan.build/address/',
  zksync: 'https://explorer.zksync.io/address/',
  scroll: 'https://scrollscan.com/address/',
}

export function getExplorerTxUrl(chain: ChainId | string, txHash: string): string {
  return `${EXPLORER_TX_BASES[chain] || EXPLORER_TX_BASES.polygon}${txHash}`
}

export function getExplorerAccountUrl(chain: ChainId | string, address: string): string {
  return `${EXPLORER_ACCOUNT_BASES[chain] || EXPLORER_ACCOUNT_BASES.polygon}${address}`
}

/**
 * Extract a short outcome name from a full question title.
 * "Will Gavin Newsom win the 2028 Democratic presidential nomination?" → "Gavin Newsom"
 * "Will the Colorado Avalanche win the 2026 Stanley Cup?" → "Colorado Avalanche"
 * "What price will Bitcoin hit in 2026? — $100K" → "$100K" (Kalshi em-dash format)
 */
export function extractOutcomeName(title: string): string {
  // Handle Kalshi "title — sub_title" format: extract the part after em-dash
  const emDashIdx = title.indexOf(' — ')
  if (emDashIdx !== -1) {
    return title.slice(emDashIdx + 3).trim()
  }

  // Handle "Will X verb..." pattern
  const m = title.match(
    /^Will\s+(.+?)\s+(?:win|be|become|get|make|reach|hit|dip|drop|rise|go|stay|leave|pass|lose|beat|sign|hold|keep|break|fall|cross|enter|start|end|close|open|flip|carry|land|move|join|lead|serve|earn|finish|place|default|remain|receive|qualify|secure|capture|take|have|run|claim|announce|declare|launch|release|strike|exceed|approve|reject|accept|deny|withdraw|suspend|cancel|defeat|deliver|achieve|nominate|select|sweep)\b/i
  )
  if (m) {
    // Strip leading "the " from extracted name
    return m[1].replace(/^the\s+/i, '')
  }

  return title
}

/**
 * Extract the differentiating part of an outcome title relative to its event title.
 * Uses two strategies: common word-prefix stripping, then word-set difference.
 *
 * "US x Iran ceasefire by December 31?" + event "US x Iran ceasefire by...?" → "December 31"
 * "Will Bitcoin hit $100K in 2026?" + event "What price will Bitcoin hit in 2026?" → "$100K"
 * "Netanyahu out by end of 2026?" + event "Netanyahu out by...?" → "end of 2026"
 */
export function extractOutcomeDiff(outcomeTitle: string, eventTitle: string): string {
  const cleanOutcome = outcomeTitle.replace(/\?$/, '').trim()
  const cleanEvent = eventTitle.replace(/\?$/, '').replace(/\.{2,}|…/g, '').trim()

  const oWords = cleanOutcome.split(/\s+/)
  const eWords = cleanEvent.split(/\s+/).filter(w => w.length > 0)

  // Strategy 1: strip shared word prefix
  let prefixLen = 0
  for (let i = 0; i < Math.min(oWords.length, eWords.length); i++) {
    if (oWords[i].toLowerCase() === eWords[i].toLowerCase()) {
      prefixLen = i + 1
    } else break
  }
  if (prefixLen > 0 && prefixLen < oWords.length) {
    return oWords.slice(prefixLen).join(' ')
  }

  // Strategy 2: word-set difference (handles word-order mismatches)
  const eventWordSet = new Set(eWords.map(w => w.toLowerCase()))
  const diffWords = oWords.filter(w => !eventWordSet.has(w.toLowerCase()))
  if (diffWords.length > 0 && diffWords.length < oWords.length) {
    return diffWords.join(' ')
  }

  return extractOutcomeName(outcomeTitle)
}

/**
 * Given a list of labels, strip the longest common word prefix and suffix
 * shared by ALL labels to produce short, differentiating names.
 *
 * ["US x Iran ceasefire by December 31", "US x Iran ceasefire by June 30"]
 *  → ["December 31", "June 30"]
 */
export function shortenLabels(labels: string[]): string[] {
  if (labels.length <= 1) return labels.map(l => l.replace(/\?$/, '').trim())

  const cleaned = labels.map(l => l.replace(/\?$/, '').trim())
  const words = cleaned.map(l => l.split(/\s+/))
  const minLen = Math.min(...words.map(w => w.length))

  // Common prefix length
  let prefixLen = 0
  for (let i = 0; i < minLen; i++) {
    const w = words[0][i].toLowerCase()
    if (words.every(ws => ws[i].toLowerCase() === w)) prefixLen = i + 1
    else break
  }

  // Common suffix length
  let suffixLen = 0
  for (let i = 0; i < minLen - prefixLen; i++) {
    const w = words[0][words[0].length - 1 - i].toLowerCase()
    if (words.every(ws => ws[ws.length - 1 - i].toLowerCase() === w)) suffixLen = i + 1
    else break
  }

  if (prefixLen === 0 && suffixLen === 0) return cleaned

  return words.map((ws, idx) => {
    const end = suffixLen > 0 ? ws.length - suffixLen : ws.length
    const short = ws.slice(prefixLen, end).join(' ')
    return short || cleaned[idx]
  })
}
