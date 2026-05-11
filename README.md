<div align="center">

# Vezta

**The Axiom/Jupiter of Prediction Markets**

Trade Polymarket + Kalshi from one terminal — pro-grade tools, real-time signals, cross-chain execution.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/license-Proprietary-red)](LICENSE)

[vezta.io](https://vezta.io) · [Docs](https://docs.vezta.io)

</div>

> **Partial source release.** This repository contains the UI architecture, component structure, and public-facing logic of the Vezta frontend. Core trading execution, exchange-integration internals, and authentication implementation are omitted.

---

## What is Vezta?

Vezta is a **prediction market trading terminal** that aggregates [Polymarket](https://polymarket.com) and [Kalshi](https://kalshi.com) — the two largest prediction market venues — into a single, high-performance interface.

Think of it as:
- **Axiom** for prediction markets — terminal-first, information-dense, degen-friendly
- **Jupiter** for order routing — smart routing to best price and liquidity across venues
- **TradeFox** for market discovery — aggregated feeds, deep filters, category navigation

Two access tiers: **Lite** for casual/Web2 users, **Pro** for experienced traders who need advanced execution and alpha tools.

---

## The Problem

Prediction markets are fragmented and under-tooled:

| Pain Point | Reality |
|---|---|
| **Venue fragmentation** | Polymarket and Kalshi have separate UX, auth systems, and liquidity — traders must context-switch constantly |
| **No unified terminal** | No platform shows both venues' order books, price charts, and depth in one view |
| **Weak execution tooling** | No TP/SL, no sniping, no limit order management across venues |
| **Zero alpha infrastructure** | No whale/insider tracking, no copy-trading, no AI-powered market predictions |
| **Crypto UX barriers** | Polymarket requires Polygon + EIP-1271 wallets; Kalshi requires US verification — each alienates different users |

---

## The Solution

Vezta solves every one of those problems:

1. **Multi-venue aggregation** — one unified feed of Polymarket + Kalshi markets with shared sorting, filtering, and search
2. **Smart order routing** — routes to the venue with the best price and liquidity at execution time
3. **Pro execution tools** — limit orders, TP/SL automation, batch orders, sniper mode for fast-moving markets
4. **Alpha layer** — real-time whale/insider monitoring, AI-generated market predictions, copy-trading from top wallets
5. **Accessible onboarding** — Google login, abstract wallet custody, cross-chain USDC deposits via LI.FI from any major chain
6. **Telegram native** — full trading bot with Mini App for mobile-first users

---

## Features

### Trading

| Feature | Description |
|---|---|
| **Market orders** | Instant execution at best available price |
| **Limit orders** | Target price with automatic execution trigger |
| **TP/SL automation** | Take-profit and stop-loss thresholds per position |
| **Sniper mode** | Monitor price levels; fire instantly when triggered |
| **Batch orders** | Place multiple orders across markets in a single action |
| **Merge / Split** | Consolidate or divide opposing YES/NO positions |
| **Counter-trade** | One-click reverse position on any market |

### Market Discovery

- Unified market table (Polymarket + Kalshi) — sortable by probability, volume, 24h change, liquidity
- Category filters: Politics, Sports, Crypto, Finance, Tech, World, Economy, Culture
- Volume / probability / liquidity preset pills (e.g., `>$100K`, `40-60%`)
- Inline sparklines and live trade bubble overlay on charts
- Trending hot-market indicators
- Short-duration markets (5-minute and 15-minute crypto up/down with custom Canvas chart)
- Arbitrage scanner across venues

### Alpha Tools

| Feature | Description |
|---|---|
| **Insider Monitor** | Real-time signal feed with 3D globe visualization of coordinated whale activity |
| **Wallet Tracker** | Follow any Polymarket address; see live positions, P&L, and activity feed |
| **Whale Alerts** | Push notification when any wallet places a trade >$20K |
| **AI Predictions** | LLM-powered probability estimates as a second opinion on market prices |
| **Copy-Trading** | Auto-replicate up to 10 tracked wallets within configurable per-trade USD budgets |

### Portfolio & Analytics

- Real-time P&L across all positions and venues
- P&L calendar (daily performance heatmap)
- Order history with venue, side, fill price, and fee breakdown
- Shareable P&L cards (Axiom/GMGN-style) optimized for social virality
- Live P&L widget for livestream integration
- Protocol-level analytics: volume, liquidity, and market distribution over time

### Rewards

- Points system: earn through trading volume, streaks, and referrals
- Tiered access (beta → standard → pro) gated by access key activation
- Referral tree with commission tracking
- Daily streaks and weekly challenge missions
- Leaderboard by total P&L, volume, and accuracy

---

## Architecture

```
┌────────────────────────────────────────────────────────────┐
│                       proxy.ts                             │
│            (Next.js middleware: route protection,          │
│             auth gating, bot UA filtering)                 │
├───────────────────────────────┬────────────────────────────┤
│       Provider Chain          │      App Router Pages      │
│  Theme → GoogleAuth → Query   │  (auth) / (dashboard)      │
│  → Auth → Wallet → WebSocket  │  / (landing) / api/        │
├───────────────────────────────┴────────────────────────────┤
│                   Feature Modules                          │
│  markets │ portfolio │ social │ monitor │ overlays         │
│  rewards │ analytics │ events │ terminal │ settings        │
├────────────────────────────────────────────────────────────┤
│                      lib/api/                              │
│  client.ts  ── fetch wrapper, Bearer auth, 401 retry       │
│  auth.ts    ── in-memory JWT, cross-tab sync               │
│  gen/       ── Kubb: types + Zod schemas + Query hooks     │
├──────────────┬─────────────────┬──────────────────────────┤
│  lib/ws/     │  lib/lifi/      │  lib/trading/            │
│  Socket.IO   │  Cross-chain    │  PnL helpers             │
│  + Jotai     │  deposits       │  Price impact            │
└──────────────┴─────────────────┴──────────────────────────┘
```

### Real-Time Data Flow

Socket.IO connects to a `/ws` namespace. Public channels — market prices, order book, trade feed, insider signals — stream without authentication. Private channels — user orders, portfolio updates, notifications — require JWT verification on connect and per-channel ownership checks.

Jotai atoms hold WebSocket state. TanStack Query handles server state with 5-minute stale time and no window-focus refetch (terminal UX — prevents data flicker on alt-tab).

### Authentication

Three-cookie system:
- `refresh_token` — httpOnly, managed by the backend; survives page reload; 7-day TTL
- `logged_in=1` — non-httpOnly; read by `proxy.ts` for route protection
- `beta_access=1` — non-httpOnly; set after access key activation; gates the full terminal

In-memory access token (15-minute TTL) with automatic refresh-and-retry on 401. Cross-tab synchronization prevents token family revocation from duplicate refresh attempts across multiple open tabs.

### Order Routing

**Polymarket** — CLOB V2 on Polygon. Users hold funds in EIP-1271 DepositWallets deployed via a factory contract. Orders placed against the Polymarket CLOB API.

**Kalshi / DFlow** — Tokenized prediction markets as SPL tokens on Solana. Non-custodial: the user's Solana wallet signs a `VersionedTransaction`; the platform co-signs and broadcasts. No custody of user funds. Fully on-chain settlement.

### Cross-Chain Deposits

LI.FI SDK routes USDC from any of 5 supported chains (Ethereum, Polygon, Arbitrum, Optimism, Base) and Solana to the user's Polymarket DepositWallet on Polygon. Users never manually bridge.

---

## Tech Stack

### Core Framework

| Technology | Version | Purpose |
|---|---|---|
| Next.js | 16 | App Router, RSC, API routes, proxy middleware |
| React | 19 | UI with concurrent features, Suspense, transitions |
| TypeScript | 5 | Strict mode across the entire codebase |
| pnpm | 10 | Package manager |
| Node.js | 20 | Runtime requirement |

### Styling & UI

| Technology | Purpose |
|---|---|
| **Tailwind CSS v4** | CSS-first config via `@theme` block — no `tailwind.config.js` |
| **shadcn/ui** (new-york style) | Headless component primitives, RSC-compatible |
| **Radix UI** | Accessible overlays, dropdowns, dialogs, tooltips |
| **Lucide React** | Consistent icon system |
| **Space Grotesk** | Primary UI font — headers, labels, navigation |
| **JetBrains Mono** | Data font — prices, percentages, wallet addresses |
| **GSAP + @gsap/react** | High-performance animation (landing, monitor globe) |
| **@number-flow/react** | Animated number transitions for live prices |

### State & Data Fetching

| Technology | Purpose |
|---|---|
| **TanStack Query v5** | Server state: caching, background refetch, infinite scroll, optimistic updates |
| **Jotai** | WebSocket atom state — granular reactivity without re-render cascades |
| **Zustand** | Terminal sidebar layout persistence |
| **Zod** | Runtime validation of all API responses (auto-generated by Kubb) |

### Real-Time

| Technology | Purpose |
|---|---|
| **Socket.IO v4** | WebSocket client — namespaced channels, auto-reconnect with exponential backoff |
| **BroadcastChannel** | Cross-tab JWT synchronization |

### Blockchain & Wallets

| Technology | Purpose |
|---|---|
| **@solana/wallet-adapter-react** | Phantom, Solflare, Coinbase Wallet adapters |
| **@solana/web3.js** | VersionedTransaction handling for DFlow/Kalshi orders |
| **Wagmi v2 + Viem** | EVM wallet connection for deposit modal (Polygon, ETH, Arbitrum, Optimism, Base) |
| **LI.FI SDK** | Cross-chain USDC bridging: any chain → Polygon DepositWallet |
| **@react-oauth/google** | Google OAuth for social login |

### API Layer & Code Generation

| Technology | Purpose |
|---|---|
| **Kubb** | Reads `openapi.json` → generates TypeScript types, Zod schemas, typed fetch clients, TanStack Query hooks into `lib/api/gen/` |
| **MSW v2** | Mock Service Worker — intercepts all API calls during tests |

### Data Visualization

| Technology | Purpose |
|---|---|
| **Lightweight Charts (TradingView)** | OHLC candlestick + probability line charts |
| **Recharts** | Analytics area/bar charts |
| **Custom HTML5 Canvas** | Short-duration crypto price chart — 60fps, Catmull-Rom splines, scroll-wheel zoom, velocity extrapolation |
| **React Three Fiber + react-globe.gl** | 3D globe for insider signal geographic visualization |
| **@dnd-kit** | Drag-and-drop for terminal sidebar panel reordering |

### Testing

| Technology | Purpose |
|---|---|
| **Vitest** | Unit and component tests (jsdom, 80%+ coverage enforced) |
| **Playwright** | End-to-end browser tests (Chromium) |
| **fast-check** | Property-based testing for financial math utilities |
| **Testing Library** | Component interaction queries |

---

## Design System

Dark mode only — terminal aesthetic.

| Token | Value | Usage |
|---|---|---|
| Background | `#000000` | App background |
| Surface 1 | `#0A0A0A` | Cards, panels |
| Surface 2 | `#111111` | Nested content |
| **Primary (lime)** | `#D4FF2B` | CTA buttons, active states, logo accent |
| **Success** | `#22C55E` | YES / Buy / Profit |
| **Destructive** | `#EF4444` | NO / Sell / Loss |
| Warning | `#F6851B` | Alerts, pending states |
| Border | `#262626` | Default; `#404040` on hover |
| UI Font | Space Grotesk | Navigation, labels, headings |
| Data Font | JetBrains Mono | Prices, percentages, wallet addresses |
| Corner radius | 0px (sharp) | Terminal aesthetic |
| Component style | shadcn/ui new-york | Base primitive style |

---

## Getting Started

### Prerequisites

- Node.js ≥ 20
- pnpm ≥ 10

### Install

```bash
pnpm install
cp .env.example .env.local
```

Fill in your environment variables, then:

```bash
pnpm dev   # http://localhost:3000
```

> `pnpm dev` uses `--webpack` for WASM wallet library compatibility. `pnpm build` uses Turbopack. Do not mix.

### Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api/v1` | Backend REST API base URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:3001` | Socket.IO WebSocket endpoint |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | — | Google OAuth |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | — | Reown WalletConnect project ID |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | mainnet-beta | Solana RPC |
| `NEXT_PUBLIC_SOLANA_NETWORK` | mainnet-beta | Solana network |

### Commands

```bash
pnpm dev                      # Dev server — port 3000
pnpm build                    # Production build
pnpm test                     # Vitest unit tests
pnpm test -- --coverage       # With coverage report
pnpm lint                     # ESLint
pnpm generate                 # Regenerate API client from openapi.json
```

---

## Project Structure

```
app/
├── (auth)/           # Login, onboarding, access-key pages
├── (dashboard)/      # Main app — Navbar + content + BottomStatusBar
├── (landing)/        # Public marketing page
├── api/              # Next.js API route handlers
├── tg/               # Telegram Mini App entry
└── share/, r/        # Social sharing, referral redirects

components/
├── ui/               # shadcn/ui primitives + custom components
├── layout/           # AppLayout, Navbar, BottomStatusBar
├── icons/            # Custom SVG icons
└── states/           # Skeletons, empty states, error states

features/
├── markets/          # Market browser, charts, order book, trading panels
├── portfolio/        # Positions, order history, P&L calendar
├── social/           # Leaderboard, wallet tracker, copy-trade, feed
├── monitor/          # Insider signal feed, 3D globe, whale tracker
├── overlays/         # Deposit, withdraw, KYC, notifications
├── rewards/          # Points, missions, referrals, streaks, leaderboard
├── analytics/        # Protocol analytics charts
├── events/           # Competition/event cards
├── terminal/         # Terminal sidebar (watchlist + tracker panels)
└── settings/         # Profile, trading, notification, wallet settings

hooks/               # Shared React hooks
lib/
├── api/             # Fetch client, auth state, Kubb-generated code
├── trading/         # PnL helpers, price impact utilities
├── types/           # Shared TypeScript interfaces
├── utils.ts         # cn(), formatUsd, formatPercent, shortenAddress
├── ws/              # Socket.IO client + Jotai atoms
├── lifi/            # LI.FI SDK config (cross-chain deposits)
└── mock/            # Static demo data

providers/           # Auth, wallet, query, WebSocket, theme providers
proxy.ts             # Next.js middleware
src/mocks/           # MSW v2 test handlers
```

---

## Competitive Positioning

| Feature | Polymarket | Kalshi | Manifold | **Vezta** |
|---|---|---|---|---|
| Multi-venue aggregation | ❌ | ❌ | ❌ | ✅ |
| Limit orders | ✅ | ✅ | ❌ | ✅ |
| TP/SL automation | ❌ | ❌ | ❌ | ✅ |
| Sniper mode | ❌ | ❌ | ❌ | ✅ |
| Batch orders | ❌ | ❌ | ❌ | ✅ |
| Insider / whale tracking | ❌ | ❌ | ❌ | ✅ |
| Copy-trading | ❌ | ❌ | ❌ | ✅ |
| AI market predictions | ❌ | ❌ | ❌ | ✅ |
| Telegram bot trading | ❌ | ❌ | ❌ | ✅ |
| Shareable P&L cards | ❌ | ❌ | ❌ | ✅ |
| Cross-chain USDC deposit | Partial | ❌ | ❌ | ✅ (5 chains + Solana) |
| Non-custodial | ✅ | ❌ | ❌ | ✅ |
| Rewards & referral system | ❌ | ❌ | ❌ | ✅ |
| Lite + Pro tiers | ❌ | ❌ | ❌ | ✅ |

---

## Key Technical Decisions

**Why Tailwind v4 (CSS-first)?** The `@theme` directive eliminates the JS config file, making design tokens available as native CSS variables — no build step required for token updates.

**Why Kubb over manual types?** The backend OpenAPI spec is the single source of truth. Kubb generates TypeScript interfaces, Zod schemas, typed fetch functions, and TanStack Query hooks from it automatically. Eliminates an entire category of type drift bugs.

**Why Jotai for WebSocket state?** TanStack Query is wrong for WebSocket data — it's push, not pull. Jotai atoms allow each component to subscribe to exactly the slice of real-time state it needs. Combined with Socket.IO's channel-based subscriptions, components only re-render on data they actually use.

**Why in-memory access tokens?** Storing JWTs in `localStorage` is vulnerable to XSS. In-memory storage means the token can't be exfiltrated by injected scripts.

**Why separate Lite and Pro tiers?** Prediction markets have two distinct audiences: event-curious Web2 users (who find crypto UX confusing) and experienced DeFi traders (who find existing UX too simple). Serving both with one codebase but two UX tiers maximizes addressable market.

---

## License

Proprietary — Vezta Labs. All rights reserved.
