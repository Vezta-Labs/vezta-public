# Vezta — Prediction Market Trading Terminal

[Vezta](https://vezta.io) is a prediction market trading terminal that aggregates markets from [Polymarket](https://polymarket.com) and [Kalshi](https://kalshi.com) into a Jupiter/Axiom-style trading interface.

> **Partial source release.** Core trading execution, authentication internals, and exchange-integration logic are omitted. This repository represents the UI architecture and component structure of the frontend.

## Features

- **Unified market browser** — Polymarket + Kalshi markets in a single sortable table
- **Trading terminal** — market, limit, sniper, and TP/SL order types
- **Real-time data** — live prices, order book, and trade feed via WebSocket
- **Portfolio & analytics** — P&L tracking, order history, position management
- **Wallet tracker & copy-trade** — follow top traders, auto-copy positions
- **Insider Monitor** — real-time signal feed with globe visualization
- **Rewards system** — missions, referrals, leaderboard, tier progression
- **Multi-chain deposits** — USDC via Polygon, Ethereum, Arbitrum, Optimism, Base, Solana

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 + shadcn/ui (new-york) |
| Server state | TanStack Query v5 |
| Real-time | Socket.IO v4 + Jotai atoms |
| Wallets | Solana wallet adapters + Wagmi v2 (EVM) |
| Code-gen | Kubb (OpenAPI → TypeScript + Zod + React Query) |
| Testing | Vitest + Playwright + MSW v2 |
| Package manager | pnpm |

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 10+

### Install

```bash
pnpm install
```

### Environment

```bash
cp .env.example .env.local
```

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |
| `NEXT_PUBLIC_WS_URL` | WebSocket endpoint |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | WalletConnect |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Solana RPC |

### Run

```bash
pnpm dev      # http://localhost:3000
pnpm build    # Production build
pnpm test     # Unit tests
```

## Project Structure

```
app/                  # Next.js App Router (routes, pages, API handlers)
components/           # Shared UI (shadcn/ui primitives, layout, icons)
features/
  markets/            # Market browser, trading panels, charts, order book
  portfolio/          # Positions, order history, P&L calendar
  social/             # Leaderboard, wallet tracker, copy-trade
  monitor/            # Insider signal feed + globe
  overlays/           # Deposit, withdraw, KYC, notifications
  rewards/            # Missions, referrals, streaks
  analytics/          # Protocol analytics charts
hooks/                # Shared React hooks
lib/
  api/                # Fetch client + auth state + Kubb-generated types
  trading/            # PnL helpers, price impact utilities
  types/              # Shared TypeScript interfaces
  utils/              # Formatting utilities (cn, formatUsd, …)
  ws/                 # WebSocket client + Jotai atoms
  lifi/               # LI.FI SDK config (cross-chain deposits)
providers/            # React context (auth, wallet, query, WebSocket)
proxy.ts              # Next.js middleware (route protection)
```

## License

Proprietary — Vezta Labs. All rights reserved.
